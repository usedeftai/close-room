from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from app.constants.llm import ProviderName
from app.schemas.base import CamelModel


class ReconciliationAgentSkillCreate(CamelModel):
    skill_key: str
    skill_label: str
    skill_description: str = ""
    prompt_injection: str = ""
    source: Optional[Literal["built_in", "remote"]] = "remote"

class ReconciliationAgentSkillOut(CamelModel):
    id: UUID
    agent_id: UUID
    skill_key: str
    skill_label: str
    skill_description: str
    prompt_injection: str
    created_at: datetime
    
    model_config = {"from_attributes": True}


class ReconciliationAgentCreate(CamelModel):
    name: str
    provider: ProviderName
    system_prompt: str
    skills: list[ReconciliationAgentSkillCreate] = []


class ReconciliationAgentOut(CamelModel):
    id: UUID
    org_id: UUID
    created_by_user_id: UUID
    name: str
    provider: ProviderName
    system_prompt: str
    skills: list[ReconciliationAgentSkillOut] = []
    created_at: datetime

    model_config = {"from_attributes": True}
