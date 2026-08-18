from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import ActorType, SessionEventType
from app.models import SessionEvent


async def record_event(
    db: AsyncSession,
    *,
    recon_session_id: UUID,
    actor_type: ActorType,
    actor_id: UUID | None,
    event_type: SessionEventType,
    payload: dict,
) -> SessionEvent:
    event = SessionEvent(
        recon_session_id=recon_session_id,
        actor_type=actor_type,
        actor_id=actor_id,
        event_type=event_type,
        payload=payload,
    )
    db.add(event)
    await db.commit()
    return event
