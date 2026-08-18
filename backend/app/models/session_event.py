import uuid

from sqlalchemy import Enum as SAEnum, ForeignKey, Index
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.constants import ActorType, SessionEventType
from app.models.base import Base, TimestampMixin, UUIDPKMixin


class SessionEvent(UUIDPKMixin, TimestampMixin, Base):
    """Append-only audit log — no updates or deletes, ever."""

    __tablename__ = "session_events"
    __table_args__ = (Index("ix_session_events_session_id_created_at", "recon_session_id", "created_at"),)

    recon_session_id: Mapped[uuid.UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("recon_sessions.id"), nullable=False
    )
    actor_type: Mapped[ActorType] = mapped_column(SAEnum(ActorType, name="actor_type"), nullable=False)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(PGUUID(as_uuid=True), nullable=True)
    event_type: Mapped[SessionEventType] = mapped_column(
        SAEnum(SessionEventType, name="session_event_type"), nullable=False
    )
    payload: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
