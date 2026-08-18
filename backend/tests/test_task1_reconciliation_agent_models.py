"""Unit tests for Sub-task 1: ReconciliationAgent and ReconciliationAgentSkill models and schemas."""

import uuid
from datetime import datetime, timezone

import pytest

from app.constants.llm import ProviderName
from app.models.reconciliation_agent import ReconciliationAgent
from app.models.reconciliation_agent_skill import ReconciliationAgentSkill
from app.models.recon_session import ReconSession
from app.schemas.reconciliation_agent import (
    ReconciliationAgentCreate,
    ReconciliationAgentOut,
    ReconciliationAgentSkillCreate,
    ReconciliationAgentSkillOut,
)


# ---------------------------------------------------------------------------
# Model structure tests
# ---------------------------------------------------------------------------

class TestReconciliationAgentModel:
    def test_tablename(self):
        assert ReconciliationAgent.__tablename__ == "reconciliation_agents"

    def test_required_columns_present(self):
        cols = {c.key for c in ReconciliationAgent.__table__.columns}
        assert {"id", "org_id", "created_by_user_id", "name", "provider", "system_prompt", "created_at"}.issubset(cols)

    def test_skills_relationship_exists(self):
        assert hasattr(ReconciliationAgent, "skills")


class TestReconciliationAgentSkillModel:
    def test_tablename(self):
        assert ReconciliationAgentSkill.__tablename__ == "reconciliation_agent_skills"

    def test_required_columns_present(self):
        cols = {c.key for c in ReconciliationAgentSkill.__table__.columns}
        assert {"id", "agent_id", "skill_key", "skill_label", "skill_description", "prompt_injection", "created_at"}.issubset(cols)

    def test_agent_id_fk_references_reconciliation_agents(self):
        fk = next(
            fk for fk in ReconciliationAgentSkill.__table__.foreign_keys
            if fk.parent.name == "agent_id"
        )
        assert "reconciliation_agents.id" in str(fk.target_fullname)

    def test_cascade_delete_configured(self):
        fk = next(
            fk for fk in ReconciliationAgentSkill.__table__.foreign_keys
            if fk.parent.name == "agent_id"
        )
        assert fk.ondelete == "CASCADE"


class TestReconSessionAgentIdColumn:
    def test_agent_id_column_exists(self):
        cols = {c.key for c in ReconSession.__table__.columns}
        assert "agent_id" in cols

    def test_agent_id_is_nullable(self):
        col = ReconSession.__table__.c["agent_id"]
        assert col.nullable is True

    def test_agent_id_fk_references_reconciliation_agents(self):
        fk = next(
            (fk for fk in ReconSession.__table__.foreign_keys if fk.parent.name == "agent_id"),
            None,
        )
        assert fk is not None, "agent_id FK not found on recon_sessions"
        assert "reconciliation_agents.id" in str(fk.target_fullname)


# ---------------------------------------------------------------------------
# Schema tests
# ---------------------------------------------------------------------------

class TestReconciliationAgentSchemas:
    def test_skill_create_schema_defaults(self):
        skill = ReconciliationAgentSkillCreate(skill_key="variance_analysis", skill_label="Variance Analysis")
        assert skill.skill_description == ""
        assert skill.prompt_injection == ""

    def test_agent_create_schema_empty_skills_default(self):
        agent = ReconciliationAgentCreate(
            name="My Agent",
            provider=ProviderName.ANTHROPIC,
            system_prompt="You are a helpful assistant.",
        )
        assert agent.skills == []
        assert agent.provider == ProviderName.ANTHROPIC

    def test_agent_create_schema_with_skills(self):
        agent = ReconciliationAgentCreate(
            name="Detailed Agent",
            provider=ProviderName.GROK,
            system_prompt="Be precise.",
            skills=[
                ReconciliationAgentSkillCreate(
                    skill_key="bank_recon",
                    skill_label="Bank Reconciliation",
                    skill_description="Match bank statement to GL.",
                    prompt_injection="Always cross-reference statement lines.",
                )
            ],
        )
        assert len(agent.skills) == 1
        assert agent.skills[0].skill_key == "bank_recon"

    def test_agent_out_schema_from_attributes(self):
        """Verify from_attributes works so ORM instances can be serialised."""
        from types import SimpleNamespace
        now = datetime(2026, 8, 17, 12, 0, 0, tzinfo=timezone.utc)
        aid = uuid.uuid4()
        fake_skill = SimpleNamespace(
            id=uuid.uuid4(),
            agent_id=aid,
            skill_key="variance_analysis",
            skill_label="Variance Analysis",
            skill_description="Analyse variances.",
            prompt_injection="Focus on material variances.",
            created_at=now,
        )
        fake_agent = SimpleNamespace(
            id=aid,
            org_id=uuid.uuid4(),
            created_by_user_id=uuid.uuid4(),
            name="Test Agent",
            provider=ProviderName.ANTHROPIC,
            system_prompt="You are a reconciliation assistant.",
            skills=[fake_skill],
            created_at=now,
        )

        out = ReconciliationAgentOut.model_validate(fake_agent)
        assert out.name == "Test Agent"
        assert out.provider == ProviderName.ANTHROPIC
        assert len(out.skills) == 1
        assert out.skills[0].skill_key == "variance_analysis"

    def test_camel_case_serialisation(self):
        """Output JSON should use camelCase keys."""
        now = datetime(2026, 8, 17, 12, 0, 0, tzinfo=timezone.utc)
        skill_out = ReconciliationAgentSkillOut(
            id=uuid.uuid4(),
            agent_id=uuid.uuid4(),
            skill_key="bank_recon",
            skill_label="Bank Reconciliation",
            skill_description="Desc",
            prompt_injection="Inject",
            created_at=now,
        )
        data = skill_out.model_dump(by_alias=True)
        assert "skillKey" in data
        assert "skillLabel" in data
        assert "promptInjection" in data
        assert "skill_key" not in data
