from typing import Literal, Optional

from app.schemas.base import CamelModel


class SkillCreate(CamelModel):
    skill_key: str
    skill_label: str
    skill_description: str = ""
    prompt_injection: str = ""
    source: Optional[Literal["built_in", "remote"]] = "remote"


class SkillGenerateRequest(CamelModel):
    prompt: str
    provider: Optional[Literal["anthropic", "grok"]] = "anthropic"


class SkillOut(CamelModel):
    skill_key: str
    skill_label: str
    skill_description: str
    prompt_injection: str
    source: Literal["built_in", "remote"]
