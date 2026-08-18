import logging
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import INVITABLE_ROLES_BY_INVITER, InviteStatus, Role
from app.core.config import settings
from app.core.security import hash_password
from app.models import Invite, Organization, User
from app.services.email_service import EmailSendError, EmailService

logger = logging.getLogger(__name__)

INVITE_EXPIRY_DAYS = 7


class RoleNotInvitableError(Exception):
    pass


class InviteAlreadyPendingError(Exception):
    pass


class InviteNotFoundError(Exception):
    pass


class InviteNotPendingError(Exception):
    pass


class InviteExpiredError(Exception):
    pass


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


async def create_invite(
    db: AsyncSession,
    *,
    inviter: User,
    email: str,
    role: Role,
    email_service: EmailService,
) -> Invite:
    if role not in INVITABLE_ROLES_BY_INVITER.get(inviter.role, ()):
        raise RoleNotInvitableError()

    existing = await db.execute(
        select(Invite).where(
            Invite.org_id == inviter.org_id,
            Invite.email == email,
            Invite.status == InviteStatus.PENDING,
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise InviteAlreadyPendingError()

    invite = Invite(
        org_id=inviter.org_id,
        email=email,
        role=role,
        token=_generate_token(),
        invited_by_user_id=inviter.id,
        status=InviteStatus.PENDING,
        expires_at=datetime.now(timezone.utc) + timedelta(days=INVITE_EXPIRY_DAYS),
    )
    db.add(invite)
    await db.commit()
    await db.refresh(invite)

    org = await db.get(Organization, inviter.org_id)
    accept_url = f"{settings.frontend_base_url}/invite/{invite.token}"

    try:
        await email_service.send_invite(
            to_email=email,
            org_name=org.name if org else "CloseRoom",
            inviter_name=inviter.name,
            role_label=role.value.replace("_", " ").title(),
            accept_url=accept_url,
            expires_at=invite.expires_at,
        )
    except EmailSendError:
        logger.warning(
            "Invite %s created for %s but the email failed to send (check Postmark credentials).",
            invite.id,
            email,
        )

    return invite


async def get_invite_by_token(db: AsyncSession, token: str) -> Invite:
    result = await db.execute(select(Invite).where(Invite.token == token))
    invite = result.scalar_one_or_none()
    if invite is None:
        raise InviteNotFoundError()
    return invite


async def accept_invite(db: AsyncSession, *, token: str, name: str, password: str) -> User:
    invite = await get_invite_by_token(db, token)

    if invite.status != InviteStatus.PENDING:
        raise InviteNotPendingError()
    if invite.expires_at < datetime.now(timezone.utc):
        raise InviteExpiredError()

    user = User(
        org_id=invite.org_id,
        name=name,
        email=invite.email,
        password_hash=hash_password(password),
        role=invite.role,
    )
    db.add(user)
    invite.status = InviteStatus.ACCEPTED
    await db.commit()
    await db.refresh(user)
    return user


async def list_org_invites(db: AsyncSession, *, org_id: UUID, status: InviteStatus | None = None) -> list[Invite]:
    query = select(Invite).where(Invite.org_id == org_id)
    if status is not None:
        query = query.where(Invite.status == status)
    result = await db.execute(query)
    return list(result.scalars().all())
