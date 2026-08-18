from uuid import UUID

from pydantic import EmailStr

from app.schemas.base import CamelModel

from app.constants import Role


class SignupRequest(CamelModel):
    org_name: str
    name: str
    email: EmailStr
    password: str


class LoginRequest(CamelModel):
    email: EmailStr
    password: str


class UserOut(CamelModel):
    id: UUID
    org_id: UUID
    name: str
    email: str
    role: Role

    model_config = {"from_attributes": True}
