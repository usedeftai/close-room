"""Agent service — create, list, delete reconciliation agents."""
import uuid
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import Role
from app.constants.skills import BUILTIN_SKILLS
from app.models import ReconciliationAgent, ReconciliationAgentSkill, User
from app.schemas.reconciliation_agent import ReconciliationAgentCreate


# Build a lookup from skill_key → full BUILTIN_SKILLS entry for quick enrichment
_BUILTIN_SKILL_MAP: dict[str, dict] = {s["skill_key"]: s for s in BUILTIN_SKILLS}


async def list_agents(db: AsyncSession, org_id: UUID) -> list[ReconciliationAgent]:
    """Return all agents for the given org, with skills loaded via selectin."""
    result = await db.execute(
        select(ReconciliationAgent).where(ReconciliationAgent.org_id == org_id)
    )
    return list(result.scalars().all())


async def create_agent(
    db: AsyncSession,
    user: User,
    payload: ReconciliationAgentCreate,
) -> ReconciliationAgent:
    """Create a new agent for the user's org with the provided skills."""
    agent = ReconciliationAgent(
        org_id=user.org_id,
        created_by_user_id=user.id,
        name=payload.name,
        provider=payload.provider,
        system_prompt=payload.system_prompt,
    )
    db.add(agent)
    await db.flush()  # Get the agent.id before inserting skills

    for skill_in in payload.skills:
        # Enrich with prompt_injection from built-in registry if not provided
        builtin = _BUILTIN_SKILL_MAP.get(skill_in.skill_key)
        prompt_injection = skill_in.prompt_injection or (builtin["prompt_injection"] if builtin else "")

        skill = ReconciliationAgentSkill(
            agent_id=agent.id,
            skill_key=skill_in.skill_key,
            skill_label=skill_in.skill_label,
            skill_description=skill_in.skill_description or (builtin["skill_description"] if builtin else ""),
            prompt_injection=prompt_injection,
        )
        db.add(skill)

    await db.commit()
    await db.refresh(agent)
    return agent


async def delete_agent(
    db: AsyncSession,
    user: User,
    agent_id: UUID,
) -> None:
    """Delete an agent. Only the owner or a CONTROLLER may delete."""
    agent = await db.get(ReconciliationAgent, agent_id)
    if agent is None or agent.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Agent not found")

    if agent.created_by_user_id != user.id and user.role != Role.CONTROLLER:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the agent owner or a controller can delete this agent")

    await db.delete(agent)
    await db.commit()
