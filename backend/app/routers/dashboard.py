from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants.routes import DASHBOARD_PREFIX
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.dashboard import DashboardSummary
from app.services.dashboard_service import get_dashboard_summary

router = APIRouter(prefix=DASHBOARD_PREFIX, tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
async def dashboard_summary(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> DashboardSummary:
    return await get_dashboard_summary(db, org_id=user.org_id)
