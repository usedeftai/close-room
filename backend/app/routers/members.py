from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants.routes import MEMBERS_PREFIX
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.user import MemberOut
from app.services.member_service import list_members

router = APIRouter(prefix=MEMBERS_PREFIX, tags=["members"])


@router.get("", response_model=list[MemberOut])
async def get_members(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[MemberOut]:
    return await list_members(db, org_id=user.org_id)
