import uuid
from datetime import date

from sqlalchemy import Date, Enum as SAEnum, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.constants import CloseCycleStatus
from app.models.base import Base, TimestampMixin, UUIDPKMixin


class CloseCycle(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "close_cycles"
    __table_args__ = (
        Index("ix_close_cycles_org_id", "org_id"),
        Index("ix_close_cycles_org_id_status", "org_id", "status"),
    )

    org_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[CloseCycleStatus] = mapped_column(
        SAEnum(CloseCycleStatus, name="close_cycle_status"), nullable=False, default=CloseCycleStatus.OPEN
    )
