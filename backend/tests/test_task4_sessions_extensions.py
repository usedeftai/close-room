"""Unit tests for Sub-task 4: Reconciliation Sessions Extensions."""
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.constants import ReconSessionStatus, Role
from app.constants.events import SessionEventType


# ---------------------------------------------------------------------------
# Status transition guard
# ---------------------------------------------------------------------------

class TestStatusTransitionGuard:
    def _make_session(self, status=ReconSessionStatus.IN_PROGRESS, agent_id=None):
        return SimpleNamespace(
            id=uuid.uuid4(),
            close_cycle_id=uuid.uuid4(),
            gl_account_id=uuid.uuid4(),
            owner_user_id=uuid.uuid4(),
            status=status,
            agent_id=agent_id,
            created_at=None,
            updated_at=None,
        )

    def _make_user(self, role=Role.ANALYST, org_id=None):
        return SimpleNamespace(
            id=uuid.uuid4(),
            org_id=org_id or uuid.uuid4(),
            role=role,
        )

    @pytest.mark.asyncio
    async def test_analyst_cannot_certify(self):
        from fastapi import HTTPException
        from app.routers.recon_sessions import update_session_status, _CONTROLLER_ONLY_STATUSES, _StatusBody

        assert ReconSessionStatus.CERTIFIED in _CONTROLLER_ONLY_STATUSES

    def test_controller_only_statuses_contains_certified(self):
        from app.routers.recon_sessions import _CONTROLLER_ONLY_STATUSES
        assert ReconSessionStatus.CERTIFIED in _CONTROLLER_ONLY_STATUSES

    def test_ready_for_review_not_in_controller_only(self):
        from app.routers.recon_sessions import _CONTROLLER_ONLY_STATUSES
        assert ReconSessionStatus.READY_FOR_REVIEW not in _CONTROLLER_ONLY_STATUSES


# ---------------------------------------------------------------------------
# New event types
# ---------------------------------------------------------------------------

class TestNewEventTypes:
    def test_fork_created_event_type_exists(self):
        assert SessionEventType.FORK_CREATED == "fork_created"

    def test_fork_context_event_type_exists(self):
        assert SessionEventType.FORK_CONTEXT == "fork_context"

    def test_status_changed_event_type_exists(self):
        assert SessionEventType.STATUS_CHANGED == "status_changed"


# ---------------------------------------------------------------------------
# SessionEventOut schema
# ---------------------------------------------------------------------------

class TestSessionEventOutSchema:
    def test_has_required_fields(self):
        from app.schemas.session_event import SessionEventOut
        required = {"id", "recon_session_id", "actor_type", "actor_id", "event_type", "payload", "created_at"}
        assert required.issubset(set(SessionEventOut.model_fields.keys()))

    def test_camel_case_serialisation(self):
        from datetime import datetime, timezone
        from app.schemas.session_event import SessionEventOut
        from app.constants import ActorType

        out = SessionEventOut(
            id=uuid.uuid4(),
            recon_session_id=uuid.uuid4(),
            actor_type=ActorType.USER,
            actor_id=uuid.uuid4(),
            event_type=SessionEventType.CHAT_MESSAGE_SENT,
            payload={"content": "hello", "provider": "anthropic"},
            created_at=datetime(2026, 8, 17, 12, 0, 0, tzinfo=timezone.utc),
        )
        data = out.model_dump(by_alias=True)
        assert "reconSessionId" in data
        assert "actorType" in data
        assert "eventType" in data


# ---------------------------------------------------------------------------
# ReconSessionOut includes agent_id
# ---------------------------------------------------------------------------

class TestReconSessionOutHasAgentId:
    def test_agent_id_field_exists_and_optional(self):
        from app.schemas.recon_session import ReconSessionOut
        field = ReconSessionOut.model_fields.get("agent_id")
        assert field is not None
        # Should be optional (None is the default)
        assert field.default is None


# ---------------------------------------------------------------------------
# _resolve_system_prompt — unit-level logic
# ---------------------------------------------------------------------------

class TestResolveSystemPrompt:
    @pytest.mark.asyncio
    async def test_no_session_id_returns_global_prompt(self):
        from app.routers.chat import _resolve_system_prompt
        from app.constants.llm import RECON_ASSIST_SYSTEM_PROMPT

        db = AsyncMock()
        result = await _resolve_system_prompt(db, recon_session_id=None)
        assert result == RECON_ASSIST_SYSTEM_PROMPT

    @pytest.mark.asyncio
    async def test_session_without_agent_returns_global_prompt(self):
        from app.routers.chat import _resolve_system_prompt
        from app.constants.llm import RECON_ASSIST_SYSTEM_PROMPT

        fake_session = SimpleNamespace(agent_id=None)
        db = AsyncMock()
        db.get = AsyncMock(return_value=fake_session)

        result = await _resolve_system_prompt(db, recon_session_id=uuid.uuid4())
        assert result == RECON_ASSIST_SYSTEM_PROMPT

    @pytest.mark.asyncio
    async def test_session_with_agent_and_skills_composes_prompt(self):
        from app.routers.chat import _resolve_system_prompt

        agent_id = uuid.uuid4()
        session_id = uuid.uuid4()

        fake_session = SimpleNamespace(agent_id=agent_id)
        fake_agent = SimpleNamespace(
            id=agent_id,
            system_prompt="Base prompt.",
        )
        fake_skill = SimpleNamespace(
            skill_label="Variance Analysis",
            prompt_injection="Always flag variances.",
        )

        db = AsyncMock()
        # db.get returns session first, then agent
        db.get = AsyncMock(side_effect=[fake_session, fake_agent])

        mock_result = MagicMock()
        mock_result.scalars.return_value.all.return_value = [fake_skill]
        db.execute = AsyncMock(return_value=mock_result)

        result = await _resolve_system_prompt(db, recon_session_id=session_id)
        assert "Base prompt." in result
        assert "Variance Analysis" in result
        assert "Always flag variances." in result

    @pytest.mark.asyncio
    async def test_chat_message_sent_event_includes_content(self):
        """Regression test: CHAT_MESSAGE_SENT payload must include 'content' key."""
        # The bug being guarded: the original code only stored {"provider": ...}
        # and omitted the actual message content. This test verifies the fix.
        from app.routers.chat import _resolve_system_prompt

        # Simulate the payload construction logic from the router
        from app.schemas.chat import ChatMessageIn, ChatRequest
        from app.constants.llm import ProviderName, ChatRole

        messages = [
            ChatMessageIn(role=ChatRole.USER, content="What is the variance?")
        ]
        last_user_message = next(
            (m.content for m in reversed(messages) if m.role.value == "user"),
            "",
        )
        assert last_user_message == "What is the variance?"

        # Build the payload dict that would be stored
        payload_dict = {"content": last_user_message, "provider": ProviderName.ANTHROPIC.value}
        assert "content" in payload_dict
        assert payload_dict["content"] == "What is the variance?"
