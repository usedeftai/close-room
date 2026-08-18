from datetime import datetime
from uuid import UUID

from app.schemas.base import CamelModel

from app.constants import InviteStatus, Role


class MemberOut(CamelModel):
    id: UUID
    name: str
    email: str
    role: Role
    is_pending: bool
    invite_status: InviteStatus | None = None
    created_at: datetime
