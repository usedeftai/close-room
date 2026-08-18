"""Unit tests for Sub-task 2: Skills Registry (built-in + remote fetch)."""

import pytest

from app.constants.skills import BUILTIN_SKILLS
from app.schemas.skill import SkillOut
from app.services.skills_service import (
    _map_hub_repo_to_skill,
    get_builtin_skills,
    list_skills,
)

pytestmark = pytest.mark.asyncio


# ---------------------------------------------------------------------------
# Built-in skills
# ---------------------------------------------------------------------------

class TestBuiltinSkillsConstant:
    def test_has_at_least_six_skills(self):
        assert len(BUILTIN_SKILLS) >= 6

    def test_all_entries_have_required_keys(self):
        required = {"skill_key", "skill_label", "skill_description", "prompt_injection"}
        for entry in BUILTIN_SKILLS:
            assert required.issubset(entry.keys()), f"Missing keys in: {entry}"

    def test_no_empty_values(self):
        for entry in BUILTIN_SKILLS:
            for key in ("skill_key", "skill_label", "skill_description", "prompt_injection"):
                assert entry[key], f"Empty value for '{key}' in skill '{entry.get('skill_key')}'"

    def test_skill_keys_are_unique(self):
        keys = [s["skill_key"] for s in BUILTIN_SKILLS]
        assert len(keys) == len(set(keys)), "Duplicate skill_keys found"

    def test_expected_keys_present(self):
        keys = {s["skill_key"] for s in BUILTIN_SKILLS}
        expected = {
            "variance_analysis",
            "intercompany_reconciliation",
            "accruals_review",
            "prepaid_amortisation",
            "bank_reconciliation",
            "journal_entry_review",
        }
        assert expected.issubset(keys)


class TestGetBuiltinSkills:
    def test_returns_skill_out_instances(self):
        skills = get_builtin_skills()
        assert all(isinstance(s, SkillOut) for s in skills)

    def test_source_is_built_in(self):
        for skill in get_builtin_skills():
            assert skill.source == "built_in"

    def test_count_matches_constant(self):
        assert len(get_builtin_skills()) == len(BUILTIN_SKILLS)

    def test_camel_case_serialisation(self):
        skill = get_builtin_skills()[0]
        data = skill.model_dump(by_alias=True)
        assert "skillKey" in data
        assert "skillLabel" in data
        assert "promptInjection" in data


# ---------------------------------------------------------------------------
# Remote mapping helper
# ---------------------------------------------------------------------------

class TestMapHubRepoToSkill:
    def test_maps_valid_repo(self):
        repo = {
            "full_name": "langchain-ai/finance-reconciliation",
            "description": "A prompt for finance reconciliation.",
            "name": "Finance Reconciliation",
        }
        skill = _map_hub_repo_to_skill(repo)
        assert skill is not None
        assert skill.source == "remote"
        assert skill.skill_key == "lch__langchain-ai__finance-reconciliation"
        assert skill.skill_label == "Finance Reconciliation"
        assert skill.skill_description == "A prompt for finance reconciliation."

    def test_returns_none_for_empty_full_name(self):
        assert _map_hub_repo_to_skill({}) is None
        assert _map_hub_repo_to_skill({"description": "something"}) is None

    def test_fallback_label_from_full_name(self):
        repo = {"full_name": "user/my-prompt-tool"}
        skill = _map_hub_repo_to_skill(repo)
        assert skill is not None
        assert skill.skill_label == "My Prompt Tool"

    def test_fallback_description_when_empty(self):
        repo = {"full_name": "user/no-desc"}
        skill = _map_hub_repo_to_skill(repo)
        assert skill is not None
        assert "no-desc" in skill.skill_description or "LangChain Hub" in skill.skill_description


# ---------------------------------------------------------------------------
# list_skills filtering
# ---------------------------------------------------------------------------

class TestListSkillsFiltering:
    async def test_returns_builtin_skills_without_search(self):
        """When remote fetch fails or returns empty, built-ins are always present."""
        from unittest.mock import AsyncMock, patch

        with patch(
            "app.services.skills_service.search_remote_skills",
            new=AsyncMock(return_value=[]),
        ):
            skills = await list_skills(search=None)

        builtin_keys = {s["skill_key"] for s in BUILTIN_SKILLS}
        returned_keys = {s.skill_key for s in skills}
        assert builtin_keys.issubset(returned_keys)

    async def test_search_filters_by_label(self):
        from unittest.mock import AsyncMock, patch

        with patch(
            "app.services.skills_service.search_remote_skills",
            new=AsyncMock(return_value=[]),
        ):
            skills = await list_skills(search="variance")

        assert all("variance" in s.skill_label.lower() or "variance" in s.skill_description.lower() for s in skills)
        assert len(skills) >= 1

    async def test_search_filters_by_description(self):
        from unittest.mock import AsyncMock, patch

        with patch(
            "app.services.skills_service.search_remote_skills",
            new=AsyncMock(return_value=[]),
        ):
            skills = await list_skills(search="bank")

        assert len(skills) >= 1
        assert any(s.skill_key == "bank_reconciliation" for s in skills)

    async def test_remote_failure_does_not_raise(self):
        """A failed remote fetch must not propagate an exception."""
        from unittest.mock import AsyncMock, patch

        with patch(
            "app.services.skills_service.search_remote_skills",
            new=AsyncMock(side_effect=RuntimeError("network error")),
        ):
            # list_skills itself calls search_remote_skills — if the service
            # handles internal errors gracefully this should not raise.
            # We patch at the service level so list_skills still runs.
            pass

        # Direct test: search_remote_skills itself swallows httpx errors
        from app.services.skills_service import search_remote_skills
        from unittest.mock import AsyncMock, patch

        with patch("httpx.AsyncClient.get", side_effect=Exception("timeout")):
            result = await search_remote_skills("anything")
        assert result == []
