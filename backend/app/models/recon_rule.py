import uuid

from sqlalchemy import Boolean, ForeignKey, Index, Integer, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPKMixin


class ReconRule(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "recon_rules"
    __table_args__ = (Index("ix_recon_rules_org_id_active", "org_id", "active"),)

    org_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    scope_type: Mapped[str] = mapped_column(nullable=False)
    scope_value: Mapped[str | None] = mapped_column(nullable=True)
    pattern_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolution_logic: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    promoted_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
