from fastapi import APIRouter, status

from app.constants.routes import SKILLS_PREFIX
from app.schemas.skill import SkillCreate, SkillGenerateRequest, SkillOut
from app.services.skills_service import add_custom_skill, generate_skill_with_ai, list_skills

router = APIRouter(prefix=SKILLS_PREFIX, tags=["skills"])


@router.get("", response_model=list[SkillOut])
async def get_skills(search: str | None = None) -> list[SkillOut]:
    """Return all available skills (built-in + remote LangChain Hub), optionally filtered."""
    return await list_skills(search)


@router.post("", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
async def post_skill(payload: SkillCreate) -> SkillOut:
    """Create and persist a new custom reconciliation skill or rule in the registry."""
    return add_custom_skill(payload)


@router.post("/generate", response_model=SkillOut)
async def generate_skill(payload: SkillGenerateRequest) -> SkillOut:
    """Generate a structured reconciliation skill draft from AI (ephemeral draft, not yet persisted)."""
    return await generate_skill_with_ai(payload.prompt, payload.provider or "anthropic")

