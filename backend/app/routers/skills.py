from fastapi import APIRouter, status

from app.constants.routes import SKILLS_PREFIX
from app.schemas.skill import SkillCreate, SkillOut
from app.services.skills_service import add_custom_skill, list_skills

router = APIRouter(prefix=SKILLS_PREFIX, tags=["skills"])


@router.get("", response_model=list[SkillOut])
async def get_skills(search: str | None = None) -> list[SkillOut]:
    """Return all available skills (built-in + remote LangChain Hub), optionally filtered."""
    return await list_skills(search)


@router.post("", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
async def post_skill(payload: SkillCreate) -> SkillOut:
    """Create a new custom reconciliation skill or rule."""
    return add_custom_skill(payload)
