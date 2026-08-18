from datetime import date
from uuid import UUID

from app.schemas.base import CamelModel

from app.constants import CloseCycleStatus


class CloseCycleOut(CamelModel):
    id: UUID
    period_start: date
    period_end: date
    status: CloseCycleStatus

    model_config = {"from_attributes": True}
