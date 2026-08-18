from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import ActorType, Role, ReconSessionStatus, SessionEventType
from app.constants.routes import RECON_SESSIONS_PREFIX
from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.langgraph.fork_summary_graph import build_fork_summary_graph, format_events_as_history
from app.llm.factory import get_provider
from app.models import GLAccount, ReconSession, SessionEvent, User
from app.models.reconciliation_agent import ReconciliationAgent
from app.models.reconciliation_agent_skill import ReconciliationAgentSkill
from app.schemas.recon_session import ReconSessionOut
from app.schemas.session_event import SessionEventOut
from app.services.session_event_service import record_event
from app.ws.manager import manager as ws_manager

router = APIRouter(prefix=RECON_SESSIONS_PREFIX, tags=["recon-sessions"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _get_session_in_org(
    db: AsyncSession,
    session_id: UUID,
    org_id: UUID,
) -> ReconSession:
    """Load a ReconSession and verify it belongs to the user's org."""
    session = await db.get(ReconSession, session_id)
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Recon session not found")
    account = await db.get(GLAccount, session.gl_account_id)
    if account is None or account.org_id != org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Recon session not found")
    return session


# ---------------------------------------------------------------------------
# Existing endpoints
# ---------------------------------------------------------------------------

@router.get("", response_model=list[ReconSessionOut])
async def list_recon_sessions(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> list[ReconSession]:
    result = await db.execute(
        select(ReconSession).join(GLAccount, GLAccount.id == ReconSession.gl_account_id).where(
            GLAccount.org_id == user.org_id
        )
    )
    return list(result.scalars().all())


@router.get("/{session_id}", response_model=ReconSessionOut)
async def get_recon_session(
    session_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> ReconSession:
    return await _get_session_in_org(db, session_id, user.org_id)


# ---------------------------------------------------------------------------
# New: assign agent
# ---------------------------------------------------------------------------

class AssignAgentPayload:
    """Simple inline model — avoids creating a full schema file for one field."""
    pass


from pydantic import BaseModel


class _AssignAgentBody(BaseModel):
    agent_id: UUID


@router.patch("/{session_id}/agent", response_model=ReconSessionOut)
async def assign_agent_to_session(
    session_id: UUID,
    body: _AssignAgentBody,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReconSession:
    """Assign (or reassign) a reconciliation agent to a session."""
    session = await _get_session_in_org(db, session_id, user.org_id)

    # Verify the agent belongs to the same org
    agent = await db.get(ReconciliationAgent, body.agent_id)
    if agent is None or agent.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Agent not found")

    session.agent_id = body.agent_id
    await db.commit()
    await db.refresh(session)

    # Broadcast live board update
    account = await db.get(GLAccount, session.gl_account_id)
    await ws_manager.broadcast_to_org(
        user.org_id,
        "session_updated",
        {"session_id": str(session.id), "agent_id": str(session.agent_id)},
    )

    return session


# ---------------------------------------------------------------------------
# New: change status
# ---------------------------------------------------------------------------

class _StatusBody(BaseModel):
    status: ReconSessionStatus


# Status transitions that require CONTROLLER role
_CONTROLLER_ONLY_STATUSES = {ReconSessionStatus.CERTIFIED}


@router.patch("/{session_id}/status", response_model=ReconSessionOut)
async def update_session_status(
    session_id: UUID,
    body: _StatusBody,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReconSession:
    """Update the status of a reconciliation session.

    Any authenticated user may set 'ready_for_review' or lower.
    Only CONTROLLER may set 'certified'.
    """
    session = await _get_session_in_org(db, session_id, user.org_id)

    if body.status in _CONTROLLER_ONLY_STATUSES and user.role != Role.CONTROLLER:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            f"Only a controller can set status to '{body.status.value}'",
        )

    old_status = session.status
    session.status = body.status
    await db.flush()

    await record_event(
        db,
        recon_session_id=session.id,
        actor_type=ActorType.USER,
        actor_id=user.id,
        event_type=SessionEventType.STATUS_CHANGED,
        payload={"from": old_status.value, "to": body.status.value},
    )

    await db.refresh(session)

    # Broadcast live board update
    await ws_manager.broadcast_to_org(
        user.org_id,
        "session_updated",
        {"session_id": str(session.id), "status": body.status.value},
    )

    return session


# ---------------------------------------------------------------------------
# New: get session events (audit trail)
# ---------------------------------------------------------------------------

@router.get("/{session_id}/events", response_model=list[SessionEventOut])
async def get_session_events(
    session_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[SessionEvent]:
    """Return the ordered event log for a reconciliation session."""
    # Verify the session is accessible by this user's org
    await _get_session_in_org(db, session_id, user.org_id)

    result = await db.execute(
        select(SessionEvent)
        .where(SessionEvent.recon_session_id == session_id)
        .order_by(SessionEvent.created_at)
    )
    return list(result.scalars().all())


# ---------------------------------------------------------------------------
# New: fork a session (LangGraph-powered summary generation)
# ---------------------------------------------------------------------------

@router.post("/{session_id}/fork", response_model=ReconSessionOut, status_code=status.HTTP_201_CREATED)
async def fork_session(
    session_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReconSession:
    """Fork a reconciliation session.

    1. Load the source session's events and agent.
    2. Run the LangGraph fork_summary_graph to produce a handoff summary.
    3. Create a new ReconSession copying the agent_id and close_cycle_id.
    4. Write FORK_CREATED on the source, FORK_CONTEXT on the new session.
    """
    source = await _get_session_in_org(db, session_id, user.org_id)

    # Load source session events
    event_result = await db.execute(
        select(SessionEvent)
        .where(SessionEvent.recon_session_id == session_id)
        .order_by(SessionEvent.created_at)
    )
    events = list(event_result.scalars().all())

    # Determine provider and system prompt (fall back to defaults if no agent assigned)
    provider_name = None
    agent_system_prompt = ""
    if source.agent_id is not None:
        agent = await db.get(ReconciliationAgent, source.agent_id)
        if agent is not None:
            provider_name = agent.provider
            agent_system_prompt = agent.system_prompt

    from app.constants.llm import ProviderName
    effective_provider_name = provider_name or ProviderName.ANTHROPIC
    provider = get_provider(effective_provider_name, settings)

    # Run LangGraph summarisation graph
    graph = build_fork_summary_graph(provider)
    history_text = format_events_as_history(events)
    result = await graph.ainvoke({
        "history_text": history_text,
        "provider_name": effective_provider_name.value,
        "agent_system_prompt": agent_system_prompt,
        "summary": "",
    })
    summary_text: str = result.get("summary", "(No summary generated.)")

    # Create the new forked session
    new_session = ReconSession(
        close_cycle_id=source.close_cycle_id,
        gl_account_id=source.gl_account_id,
        owner_user_id=user.id,
        status=ReconSessionStatus.NOT_STARTED,
        agent_id=source.agent_id,
    )
    db.add(new_session)
    await db.flush()  # Populate new_session.id

    # Audit events
    await record_event(
        db,
        recon_session_id=source.id,
        actor_type=ActorType.USER,
        actor_id=user.id,
        event_type=SessionEventType.FORK_CREATED,
        payload={"forked_to": str(new_session.id)},
    )
    await record_event(
        db,
        recon_session_id=new_session.id,
        actor_type=ActorType.SYSTEM,
        actor_id=None,
        event_type=SessionEventType.FORK_CONTEXT,
        payload={"forked_from": str(source.id), "summary": summary_text},
    )

    await db.commit()
    await db.refresh(new_session)
    return new_session
