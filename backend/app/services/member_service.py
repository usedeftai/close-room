from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import InviteStatus
from app.models import Invite, User
from app.schemas.user import MemberOut


async def list_members(db: AsyncSession, *, org_id: UUID) -> list[MemberOut]:
    users_result = await db.execute(select(User).where(User.org_id == org_id))
    users = users_result.scalars().all()

    invites_result = await db.execute(
        select(Invite).where(Invite.org_id == org_id, Invite.status == InviteStatus.PENDING)
    )
    pending_invites = invites_result.scalars().all()

    members = [
        MemberOut(
            id=user.id,
            name=user.name,
            email=user.email,
            role=user.role,
            is_pending=False,
            created_at=user.created_at,
        )
        for user in users
    ]
    members += [
        MemberOut(
            id=invite.id,
            name=invite.email,
            email=invite.email,
            role=invite.role,
            is_pending=True,
            invite_status=invite.status,
            created_at=invite.created_at,
        )
        for invite in pending_invites
    ]
    return members
