import json
from collections.abc import AsyncIterator
from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import ActorType, SSEEvent, SessionEventType
from app.constants.llm import RECON_ASSIST_SYSTEM_PROMPT
from app.constants.routes import CHAT_PREFIX
from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.llm.base import ChatMessage
from app.llm.factory import get_provider
from app.models import User
from app.models.reconciliation_agent import ReconciliationAgent
from app.models.reconciliation_agent_skill import ReconciliationAgentSkill
from app.models.recon_session import ReconSession
from app.schemas.chat import ChatRequest
from app.services.session_event_service import record_event

router = APIRouter(prefix=CHAT_PREFIX, tags=["chat"])


def _sse_frame(event: SSEEvent, data: dict) -> str:
    return f"event: {event.value}\ndata: {json.dumps(data)}\n\n"


async def _resolve_system_prompt(
    db: AsyncSession,
    recon_session_id: UUID | None,
) -> str:
    """Return the effective system prompt for a chat request.

    If a session is supplied and it has an assigned agent, the agent's
    system_prompt is used, with any skill prompt_injection strings appended.
    Falls back to the global RECON_ASSIST_SYSTEM_PROMPT otherwise.
    """
    if recon_session_id is None:
        return RECON_ASSIST_SYSTEM_PROMPT

    session = await db.get(ReconSession, recon_session_id)
    if session is None or session.agent_id is None:
        return RECON_ASSIST_SYSTEM_PROMPT

    agent = await db.get(ReconciliationAgent, session.agent_id)
    if agent is None:
        return RECON_ASSIST_SYSTEM_PROMPT

    # Load skills (selectin relationship — already loaded if agent was fetched fresh)
    skill_result = await db.execute(
        select(ReconciliationAgentSkill).where(ReconciliationAgentSkill.agent_id == agent.id)
    )
    skills = list(skill_result.scalars().all())

    if not skills:
        return agent.system_prompt

    injections = "\n\n".join(
        f"[Skill: {s.skill_label}]\n{s.prompt_injection}"
        for s in skills
        if s.prompt_injection
    )
    return f"{agent.system_prompt}\n\n{injections}" if injections else agent.system_prompt


@router.post("/stream")
async def stream_chat(
    payload: ChatRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    provider = get_provider(payload.provider, settings)
    messages = [ChatMessage(role=m.role, content=m.content) for m in payload.messages]
    system_prompt = await _resolve_system_prompt(db, payload.recon_session_id)

    # Capture the user's last message for the audit log
    last_user_message = next(
        (m.content for m in reversed(payload.messages) if m.role.value == "user"),
        "",
    )

    async def event_generator() -> AsyncIterator[str]:
        full_response = ""
        try:
            async for chunk in provider.stream_chat(messages, system_prompt=system_prompt):
                full_response += chunk
                yield _sse_frame(SSEEvent.TOKEN, {"text": chunk})
            yield _sse_frame(SSEEvent.DONE, {})
        except Exception as exc:  # noqa: BLE001 - surface any provider failure as a terminal SSE event
            yield _sse_frame(SSEEvent.ERROR, {"message": str(exc)})
        finally:
            if payload.recon_session_id is not None:
                # Record the human message WITH its content (fix: was missing "content" before)
                await record_event(
                    db,
                    recon_session_id=payload.recon_session_id,
                    actor_type=ActorType.USER,
                    actor_id=user.id,
                    event_type=SessionEventType.CHAT_MESSAGE_SENT,
                    payload={"content": last_user_message, "provider": payload.provider.value},
                )
                await record_event(
                    db,
                    recon_session_id=payload.recon_session_id,
                    actor_type=ActorType.AGENT,
                    actor_id=None,
                    event_type=SessionEventType.CHAT_MESSAGE_RECEIVED,
                    payload={"provider": payload.provider.value, "content": full_response},
                )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
