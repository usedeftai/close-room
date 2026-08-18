from datetime import datetime
from uuid import UUID

from app.constants import ActorType, SessionEventType
from app.schemas.base import CamelModel


class SessionEventOut(CamelModel):
    id: UUID
    recon_session_id: UUID
    actor_type: ActorType
    actor_id: UUID | None
    event_type: SessionEventType
    payload: dict
    created_at: datetime

    model_config = {"from_attributes": True}
