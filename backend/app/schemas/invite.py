from datetime import datetime
from uuid import UUID

from pydantic import EmailStr

from app.schemas.base import CamelModel

from app.constants import InviteStatus, Role


class InviteCreateRequest(CamelModel):
    email: EmailStr
    role: Role


class InviteOut(CamelModel):
    id: UUID
    email: str
    role: Role
    status: InviteStatus
    expires_at: datetime

    model_config = {"from_attributes": True}


class InvitePublicOut(CamelModel):
    email: str
    org_name: str
    role: Role
    status: InviteStatus


class InviteAcceptRequest(CamelModel):
    name: str
    password: str
