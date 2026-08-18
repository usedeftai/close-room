import uuid

from sqlalchemy import Enum as SAEnum, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.constants import ReconSessionStatus
from app.models.base import Base, TimestampMixin, UpdatedAtMixin, UUIDPKMixin


class ReconSession(UUIDPKMixin, TimestampMixin, UpdatedAtMixin, Base):
    __tablename__ = "recon_sessions"
    __table_args__ = (
        Index("ix_recon_sessions_gl_account_close_cycle", "gl_account_id", "close_cycle_id"),
        Index("ix_recon_sessions_close_cycle_id", "close_cycle_id"),
        Index("ix_recon_sessions_owner_user_id", "owner_user_id"),
    )

    close_cycle_id: Mapped[uuid.UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("close_cycles.id"), nullable=False
    )
    gl_account_id: Mapped[uuid.UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("gl_accounts.id"), nullable=False
    )
    owner_user_id: Mapped[uuid.UUID | None] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    status: Mapped[ReconSessionStatus] = mapped_column(
        SAEnum(ReconSessionStatus, name="recon_session_status"),
        nullable=False,
        default=ReconSessionStatus.NOT_STARTED,
    )
    # Assigned reconciliation agent (optional; set after session creation)
    agent_id: Mapped[uuid.UUID | None] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("reconciliation_agents.id", ondelete="SET NULL"),
        nullable=True,
    )
    # Unused placeholder this phase — reserved for the future LangGraph orchestration phase.
    agent_graph_run_id: Mapped[str | None] = mapped_column(nullable=True)
