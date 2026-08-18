"""Seed a demo org with users, a close cycle, GL accounts, and recon sessions.

Usage:
    uv run python scripts/seed.py [--reset]
"""

import argparse
import asyncio
import sys
from datetime import date, timedelta, timezone, datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import delete, select

from app.constants import ActorType, CloseCycleStatus, ReconSessionStatus, Role, SessionEventType
from app.core.database import async_session_factory
from app.core.security import hash_password
from app.models import CloseCycle, GLAccount, Organization, ReconSession, SessionEvent, User

DEMO_ORG_NAME = "Demo Org"
DEMO_PASSWORD = "Password123!"

DEMO_USERS = [
    ("Casey Controller", "controller@closeroom.dev", Role.CONTROLLER),
    ("Riley Reviewer", "reviewer@closeroom.dev", Role.REVIEWER),
    ("Alex Analyst", "analyst1@closeroom.dev", Role.ANALYST),
    ("Jordan Analyst", "analyst2@closeroom.dev", Role.ANALYST),
]

DEMO_ACCOUNTS = [
    ("1000-CASH", "Cash", "asset", ReconSessionStatus.CERTIFIED),
    ("1200-AR", "Accounts Receivable", "asset", ReconSessionStatus.READY_FOR_REVIEW),
    ("1400-PREPAID", "Prepaid Expenses", "asset", ReconSessionStatus.IN_PROGRESS),
    ("1500-FIXED", "Fixed Assets", "asset", ReconSessionStatus.NOT_STARTED),
    ("2000-AP", "Accounts Payable", "liability", ReconSessionStatus.FLAGGED),
    ("2100-ACCRUED", "Accrued Liabilities", "liability", ReconSessionStatus.IN_PROGRESS),
    ("4000-REVENUE", "Revenue", "revenue", ReconSessionStatus.NOT_STARTED),
    ("5000-COGS", "Cost of Goods Sold", "expense", ReconSessionStatus.NOT_STARTED),
]


async def reset(db) -> None:
    result = await db.execute(select(Organization).where(Organization.name == DEMO_ORG_NAME))
    org = result.scalar_one_or_none()
    if org is None:
        return

    user_ids = (await db.execute(select(User.id).where(User.org_id == org.id))).scalars().all()
    account_ids = (await db.execute(select(GLAccount.id).where(GLAccount.org_id == org.id))).scalars().all()
    session_ids = (
        (await db.execute(select(ReconSession.id).where(ReconSession.gl_account_id.in_(account_ids))))
        .scalars()
        .all()
        if account_ids
        else []
    )

    if session_ids:
        await db.execute(delete(SessionEvent).where(SessionEvent.recon_session_id.in_(session_ids)))
        await db.execute(delete(ReconSession).where(ReconSession.id.in_(session_ids)))
    if account_ids:
        await db.execute(delete(GLAccount).where(GLAccount.id.in_(account_ids)))
    await db.execute(delete(CloseCycle).where(CloseCycle.org_id == org.id))
    if user_ids:
        await db.execute(delete(User).where(User.id.in_(user_ids)))
    await db.execute(delete(Organization).where(Organization.id == org.id))
    await db.commit()


async def seed(*, do_reset: bool) -> None:
    async with async_session_factory() as db:
        if do_reset:
            await reset(db)

        existing = await db.execute(select(Organization).where(Organization.name == DEMO_ORG_NAME))
        if existing.scalar_one_or_none() is not None:
            print(f"'{DEMO_ORG_NAME}' already seeded. Run with --reset to wipe and reseed.")
            return

        org = Organization(name=DEMO_ORG_NAME)
        db.add(org)
        await db.flush()

        users = []
        for name, email, role in DEMO_USERS:
            user = User(org_id=org.id, name=name, email=email, password_hash=hash_password(DEMO_PASSWORD), role=role)
            db.add(user)
            users.append(user)
        await db.flush()

        analysts = [u for u in users if u.role == Role.ANALYST]

        today = date.today()
        cycle = CloseCycle(
            org_id=org.id,
            period_start=today.replace(day=1),
            period_end=today,
            status=CloseCycleStatus.OPEN,
        )
        db.add(cycle)
        await db.flush()

        for i, (external_id, name, account_type, status) in enumerate(DEMO_ACCOUNTS):
            owner = analysts[i % len(analysts)]
            account = GLAccount(
                org_id=org.id,
                external_account_id=external_id,
                name=name,
                account_type=account_type,
                owner_user_id=owner.id,
            )
            db.add(account)
            await db.flush()

            session = ReconSession(
                close_cycle_id=cycle.id,
                gl_account_id=account.id,
                owner_user_id=owner.id,
                status=status,
            )
            db.add(session)
            await db.flush()

            if status != ReconSessionStatus.NOT_STARTED:
                db.add(
                    SessionEvent(
                        recon_session_id=session.id,
                        actor_type=ActorType.USER,
                        actor_id=owner.id,
                        event_type=SessionEventType.SESSION_CREATED,
                        payload={"account": name},
                    )
                )

        await db.commit()

        print(f"Seeded '{DEMO_ORG_NAME}' with {len(users)} users and {len(DEMO_ACCOUNTS)} GL accounts.\n")
        print("Login credentials (all share the same password):")
        print(f"  Password: {DEMO_PASSWORD}\n")
        for name, email, role in DEMO_USERS:
            print(f"  {role.value:>18}  {email}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--reset", action="store_true", help="Wipe and reseed the demo org")
    args = parser.parse_args()
    asyncio.run(seed(do_reset=args.reset))


if __name__ == "__main__":
    main()
