from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants.routes import AGENTS_PREFIX
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import ReconciliationAgent, User
from app.schemas.reconciliation_agent import ReconciliationAgentCreate, ReconciliationAgentOut
from app.services.agent_service import create_agent, delete_agent, list_agents

router = APIRouter(prefix=AGENTS_PREFIX, tags=["agents"])


@router.get("", response_model=list[ReconciliationAgentOut])
async def get_agents(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ReconciliationAgent]:
    """List all agents for the authenticated user's org."""
    return await list_agents(db, user.org_id)


@router.post("", response_model=ReconciliationAgentOut, status_code=status.HTTP_201_CREATED)
async def post_agent(
    payload: ReconciliationAgentCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReconciliationAgent:
    """Create a new reconciliation agent. All authenticated roles may create agents."""
    return await create_agent(db, user, payload)


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_agent(
    agent_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete an agent. Only the owner or a CONTROLLER may delete."""
    await delete_agent(db, user, agent_id)
