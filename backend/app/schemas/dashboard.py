from datetime import datetime
from uuid import UUID

from app.schemas.base import CamelModel

from app.constants import ReconSessionStatus


class DashboardAccountRow(CamelModel):
    id: UUID
    name: str
    account_type: str
    owner: str | None
    status: ReconSessionStatus
    updated_at: datetime | None


class DashboardSummary(CamelModel):
    stats: dict[ReconSessionStatus, int]
    accounts: list[DashboardAccountRow]
