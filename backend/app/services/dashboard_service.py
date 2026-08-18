from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import CloseCycleStatus, ReconSessionStatus
from app.models import CloseCycle, GLAccount, ReconSession, User
from app.schemas.dashboard import DashboardAccountRow, DashboardSummary


async def get_current_cycle(db: AsyncSession, *, org_id: UUID) -> CloseCycle | None:
    result = await db.execute(
        select(CloseCycle)
        .where(CloseCycle.org_id == org_id, CloseCycle.status == CloseCycleStatus.OPEN)
        .order_by(CloseCycle.period_start.desc())
    )
    return result.scalars().first()


async def get_dashboard_summary(db: AsyncSession, *, org_id: UUID) -> DashboardSummary:
    cycle = await get_current_cycle(db, org_id=org_id)

    stats: dict[ReconSessionStatus, int] = {status: 0 for status in ReconSessionStatus}
    rows: list[DashboardAccountRow] = []

    if cycle is not None:
        result = await db.execute(
            select(GLAccount, ReconSession, User)
            .join(ReconSession, ReconSession.gl_account_id == GLAccount.id)
            .join(User, User.id == GLAccount.owner_user_id, isouter=True)
            .where(GLAccount.org_id == org_id, ReconSession.close_cycle_id == cycle.id)
        )
        for account, session, owner in result.all():
            stats[session.status] = stats.get(session.status, 0) + 1
            rows.append(
                DashboardAccountRow(
                    id=account.id,
                    name=account.name,
                    account_type=account.account_type,
                    owner=owner.name if owner else None,
                    status=session.status,
                    updated_at=session.updated_at,
                )
            )

    return DashboardSummary(stats=stats, accounts=rows)
