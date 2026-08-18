from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants.routes import CLOSE_CYCLES_PREFIX
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import CloseCycle, User
from app.schemas.close_cycle import CloseCycleOut

router = APIRouter(prefix=CLOSE_CYCLES_PREFIX, tags=["close-cycles"])


@router.get("", response_model=list[CloseCycleOut])
async def list_close_cycles(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[CloseCycle]:
    result = await db.execute(select(CloseCycle).where(CloseCycle.org_id == user.org_id))
    return list(result.scalars().all())
