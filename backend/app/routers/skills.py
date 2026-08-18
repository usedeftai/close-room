from fastapi import APIRouter

from app.constants.routes import SKILLS_PREFIX
from app.schemas.skill import SkillOut
from app.services.skills_service import list_skills

router = APIRouter(prefix=SKILLS_PREFIX, tags=["skills"])


@router.get("", response_model=list[SkillOut])
async def get_skills(search: str | None = None) -> list[SkillOut]:
    """Return all available skills (built-in + remote LangChain Hub), optionally filtered."""
    return await list_skills(search)
