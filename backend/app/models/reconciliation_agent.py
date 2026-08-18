import uuid

from sqlalchemy import ForeignKey, Index, String, Text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.constants.llm import ProviderName
from sqlalchemy import Enum as SAEnum
from app.models.base import Base, TimestampMixin, UUIDPKMixin


class ReconciliationAgent(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "reconciliation_agents"
    __table_args__ = (
        Index("ix_reconciliation_agents_org_id", "org_id"),
        Index("ix_reconciliation_agents_created_by_user_id", "created_by_user_id"),
    )

    org_id: Mapped[uuid.UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False
    )
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    provider: Mapped[ProviderName] = mapped_column(
        SAEnum(ProviderName, name="provider_name"), nullable=False
    )
    system_prompt: Mapped[str] = mapped_column(Text, nullable=False)

    # Relationship to skills (eager-loaded via joined load in queries)
    skills: Mapped[list["ReconciliationAgentSkill"]] = relationship(
        "ReconciliationAgentSkill",
        back_populates="agent",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
