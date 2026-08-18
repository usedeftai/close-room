import uuid

from sqlalchemy import ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPKMixin


class GLAccount(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "gl_accounts"
    __table_args__ = (
        Index("ix_gl_accounts_org_id", "org_id"),
        Index("ix_gl_accounts_owner_user_id", "owner_user_id"),
    )

    org_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    external_account_id: Mapped[str] = mapped_column(nullable=False)
    name: Mapped[str] = mapped_column(nullable=False)
    account_type: Mapped[str] = mapped_column(nullable=False)
    entity_id: Mapped[str | None] = mapped_column(nullable=True)
    owner_user_id: Mapped[uuid.UUID | None] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
