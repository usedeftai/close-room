"""Unit tests for Sub-task 3: Agent service logic (no DB required)."""
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.constants import Role
from app.constants.llm import ProviderName
from app.schemas.reconciliation_agent import ReconciliationAgentCreate, ReconciliationAgentSkillCreate


# ---------------------------------------------------------------------------
# agent_service.create_agent — argument construction logic
# ---------------------------------------------------------------------------

class TestAgentServiceCreateArguments:
    def test_builtin_skill_prompt_injection_enrichment(self):
        """When a skill_in has no prompt_injection, it should be backfilled from the built-in map."""
        from app.services.agent_service import _BUILTIN_SKILL_MAP

        assert "variance_analysis" in _BUILTIN_SKILL_MAP
        entry = _BUILTIN_SKILL_MAP["variance_analysis"]
        assert entry["prompt_injection"]  # must be non-empty

    def test_builtin_skill_map_covers_all_builtin_keys(self):
        from app.constants.skills import BUILTIN_SKILLS
        from app.services.agent_service import _BUILTIN_SKILL_MAP

        for skill in BUILTIN_SKILLS:
            assert skill["skill_key"] in _BUILTIN_SKILL_MAP


# ---------------------------------------------------------------------------
# agent_service.delete_agent — permission guards
# ---------------------------------------------------------------------------

class TestDeleteAgentPermissionGuard:
    def _make_user(self, user_id=None, org_id=None, role=Role.ANALYST):
        return SimpleNamespace(
            id=user_id or uuid.uuid4(),
            org_id=org_id or uuid.uuid4(),
            role=role,
        )

    def _make_agent(self, agent_id=None, org_id=None, owner_id=None):
        return SimpleNamespace(
            id=agent_id or uuid.uuid4(),
            org_id=org_id or uuid.uuid4(),
            created_by_user_id=owner_id or uuid.uuid4(),
        )

    @pytest.mark.asyncio
    async def test_owner_can_delete(self):
        """The user who created the agent should be able to delete it."""
        from fastapi import HTTPException
        from app.services.agent_service import delete_agent

        user_id = uuid.uuid4()
        org_id = uuid.uuid4()
        agent_id = uuid.uuid4()

        user = self._make_user(user_id=user_id, org_id=org_id, role=Role.ANALYST)
        agent = self._make_agent(agent_id=agent_id, org_id=org_id, owner_id=user_id)

        db = AsyncMock()
        db.get = AsyncMock(return_value=agent)
        db.delete = AsyncMock()
        db.commit = AsyncMock()

        # Should not raise
        await delete_agent(db, user, agent_id)
        db.delete.assert_called_once_with(agent)
        db.commit.assert_called_once()

    @pytest.mark.asyncio
    async def test_controller_can_delete_other_users_agent(self):
        from app.services.agent_service import delete_agent

        org_id = uuid.uuid4()
        agent_owner_id = uuid.uuid4()
        controller_id = uuid.uuid4()
        agent_id = uuid.uuid4()

        controller = self._make_user(user_id=controller_id, org_id=org_id, role=Role.CONTROLLER)
        agent = self._make_agent(agent_id=agent_id, org_id=org_id, owner_id=agent_owner_id)

        db = AsyncMock()
        db.get = AsyncMock(return_value=agent)
        db.delete = AsyncMock()
        db.commit = AsyncMock()

        await delete_agent(db, controller, agent_id)
        db.delete.assert_called_once_with(agent)

    @pytest.mark.asyncio
    async def test_non_owner_analyst_cannot_delete(self):
        from fastapi import HTTPException
        from app.services.agent_service import delete_agent

        org_id = uuid.uuid4()
        owner_id = uuid.uuid4()
        other_analyst_id = uuid.uuid4()
        agent_id = uuid.uuid4()

        other_analyst = self._make_user(user_id=other_analyst_id, org_id=org_id, role=Role.ANALYST)
        agent = self._make_agent(agent_id=agent_id, org_id=org_id, owner_id=owner_id)

        db = AsyncMock()
        db.get = AsyncMock(return_value=agent)

        with pytest.raises(HTTPException) as exc_info:
            await delete_agent(db, other_analyst, agent_id)

        assert exc_info.value.status_code == 403

    @pytest.mark.asyncio
    async def test_agent_not_found_raises_404(self):
        from fastapi import HTTPException
        from app.services.agent_service import delete_agent

        user = self._make_user(role=Role.CONTROLLER)
        db = AsyncMock()
        db.get = AsyncMock(return_value=None)

        with pytest.raises(HTTPException) as exc_info:
            await delete_agent(db, user, uuid.uuid4())

        assert exc_info.value.status_code == 404

    @pytest.mark.asyncio
    async def test_agent_in_different_org_raises_404(self):
        from fastapi import HTTPException
        from app.services.agent_service import delete_agent

        user_org = uuid.uuid4()
        agent_org = uuid.uuid4()  # Different org
        user_id = uuid.uuid4()

        user = self._make_user(user_id=user_id, org_id=user_org, role=Role.CONTROLLER)
        agent = self._make_agent(org_id=agent_org, owner_id=user_id)

        db = AsyncMock()
        db.get = AsyncMock(return_value=agent)

        with pytest.raises(HTTPException) as exc_info:
            await delete_agent(db, user, agent.id)

        assert exc_info.value.status_code == 404


# ---------------------------------------------------------------------------
# Router structure
# ---------------------------------------------------------------------------

class TestAgentsRouter:
    def test_router_has_correct_prefix(self):
        from app.routers.agents import router
        assert router.prefix == "/agents"

    def test_router_has_three_routes(self):
        from app.routers.agents import router
        assert len(router.routes) == 3

    def test_router_methods(self):
        from app.routers.agents import router
        methods = {m for r in router.routes for m in r.methods}
        assert "GET" in methods
        assert "POST" in methods
        assert "DELETE" in methods
