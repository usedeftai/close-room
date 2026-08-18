from datetime import datetime
from uuid import UUID

from app.schemas.base import CamelModel

from app.constants import ReconSessionStatus


class ReconSessionOut(CamelModel):
    id: UUID
    close_cycle_id: UUID
    gl_account_id: UUID
    owner_user_id: UUID | None
    agent_id: UUID | None = None
    status: ReconSessionStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
