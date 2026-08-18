from typing import Literal

from app.schemas.base import CamelModel


class SkillOut(CamelModel):
    skill_key: str
    skill_label: str
    skill_description: str
    prompt_injection: str
    source: Literal["built_in", "remote"]
