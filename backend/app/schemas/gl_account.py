from uuid import UUID

from app.schemas.base import CamelModel


class GLAccountOut(CamelModel):
    id: UUID
    external_account_id: str
    name: str
    account_type: str
    entity_id: str | None
    owner_user_id: UUID | None

    model_config = {"from_attributes": True}
