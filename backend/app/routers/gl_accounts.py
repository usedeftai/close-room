from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants.routes import GL_ACCOUNTS_PREFIX
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import GLAccount, User
from app.schemas.gl_account import GLAccountOut

router = APIRouter(prefix=GL_ACCOUNTS_PREFIX, tags=["gl-accounts"])


@router.get("", response_model=list[GLAccountOut])
async def list_gl_accounts(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[GLAccount]:
    result = await db.execute(select(GLAccount).where(GLAccount.org_id == user.org_id))
    return list(result.scalars().all())
