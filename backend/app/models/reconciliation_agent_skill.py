import uuid

from sqlalchemy import ForeignKey, Index, String, Text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDPKMixin


class ReconciliationAgentSkill(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "reconciliation_agent_skills"
    __table_args__ = (
        Index("ix_reconciliation_agent_skills_agent_id", "agent_id"),
    )

    agent_id: Mapped[uuid.UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("reconciliation_agents.id", ondelete="CASCADE"),
        nullable=False,
    )
    skill_key: Mapped[str] = mapped_column(String, nullable=False)
    skill_label: Mapped[str] = mapped_column(String, nullable=False)
    skill_description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    prompt_injection: Mapped[str] = mapped_column(Text, nullable=False, default="")

    agent: Mapped["ReconciliationAgent"] = relationship(
        "ReconciliationAgent", back_populates="skills"
    )
