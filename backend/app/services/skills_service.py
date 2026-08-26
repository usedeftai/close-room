"""Skills registry service.

Merges built-in skills (hard-coded) with remote skills fetched from the LangChain Hub
public API (https://api.hub.langchain.com). Remote results are cached in-process for
REMOTE_CACHE_TTL_SECONDS to avoid hammering the external API during demos.
"""
import json
import re
import time
from typing import Any

import httpx

from app.constants import ChatRole, ProviderName
from app.constants.skills import BUILTIN_SKILLS
from app.core.config import settings
from app.llm.base import ChatMessage
from app.llm.factory import get_provider
from app.schemas.skill import SkillCreate, SkillOut

# ---------------------------------------------------------------------------
# Remote fetch configuration
# ---------------------------------------------------------------------------

LANGCHAIN_HUB_SEARCH_URL = "https://api.hub.langchain.com/repos/"
REMOTE_FETCH_LIMIT = 20
REMOTE_CACHE_TTL_SECONDS = 600  # 10 minutes

# In-process TTL cache: maps query → (timestamp, list[SkillOut])
_remote_cache: dict[str, tuple[float, list[SkillOut]]] = {}

# Custom user-created skills
_custom_skills: list[SkillOut] = []


def add_custom_skill(payload: SkillCreate) -> SkillOut:
    """Register or update a custom skill in the skills registry."""
    skill = SkillOut(
        skill_key=payload.skill_key,
        skill_label=payload.skill_label,
        skill_description=payload.skill_description or "",
        prompt_injection=payload.prompt_injection or "",
        source=payload.source or "remote",
    )
    for i, existing in enumerate(_custom_skills):
        if existing.skill_key == skill.skill_key:
            _custom_skills[i] = skill
            return skill
    _custom_skills.append(skill)
    return skill


def _map_hub_repo_to_skill(repo: dict[str, Any]) -> SkillOut | None:
    """Map a LangChain Hub repo dict to a SkillOut.

    Returns None if the repo lacks the minimum required fields.
    """
    full_name: str = repo.get("full_name") or repo.get("repo_handle") or ""
    description: str = repo.get("description") or repo.get("short_description") or ""
    if not full_name:
        return None

    # Derive a stable skill_key from the full_name (owner/repo → owner__repo)
    skill_key = "lch__" + full_name.replace("/", "__").lower()
    skill_label = repo.get("name") or full_name.split("/")[-1].replace("-", " ").title()

    return SkillOut(
        skill_key=skill_key,
        skill_label=skill_label,
        skill_description=description or f"LangChain Hub prompt: {full_name}",
        prompt_injection=(
            f"Use the reasoning patterns from the '{skill_label}' prompt "
            f"(LangChain Hub: {full_name}) when appropriate."
        ),
        source="remote",
    )


async def search_remote_skills(query: str) -> list[SkillOut]:
    """Fetch and map skills from LangChain Hub, with TTL caching."""
    cache_key = query.strip().lower()
    now = time.monotonic()

    if cache_key in _remote_cache:
        cached_at, cached_skills = _remote_cache[cache_key]
        if now - cached_at < REMOTE_CACHE_TTL_SECONDS:
            return cached_skills

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                LANGCHAIN_HUB_SEARCH_URL,
                params={"limit": REMOTE_FETCH_LIMIT, "query": query or "finance"},
            )
            resp.raise_for_status()
            data = resp.json()
    except Exception:  # noqa: BLE001
        # Remote fetch failures are non-fatal — return empty list so built-ins still work
        return []

    repos: list[dict] = []
    if isinstance(data, list):
        repos = data
    elif isinstance(data, dict):
        # Handle both {"repos": [...]} and {"results": [...]} shapes
        repos = data.get("repos") or data.get("results") or []

    skills: list[SkillOut] = []
    for repo in repos:
        skill = _map_hub_repo_to_skill(repo)
        if skill is not None:
            skills.append(skill)

    _remote_cache[cache_key] = (now, skills)
    return skills


def get_builtin_skills() -> list[SkillOut]:
    return [SkillOut(**{**s, "source": "built_in"}) for s in BUILTIN_SKILLS]


async def list_skills(search: str | None = None) -> list[SkillOut]:
    """Return all available skills (built-in + custom + remote), optionally filtered by search term."""
    builtin = get_builtin_skills()
    remote = await search_remote_skills(search or "finance reconciliation accounting")

    combined = _custom_skills + builtin + remote

    if search:
        term = search.strip().lower()
        combined = [
            s for s in combined
            if term in s.skill_label.lower()
            or term in s.skill_description.lower()
            or term in s.skill_key.lower()
        ]

    return combined


def _fallback_generate_skill(prompt: str) -> SkillOut:
    """Deterministic, high-quality fallback generator when LLM providers are unavailable in test/offline environments."""
    cleaned = prompt.strip()
    words = re.findall(r"\b[A-Za-z0-9]+\b", cleaned)
    slug = "_".join(words[:4]).lower() if words else "custom_rule"
    title_words = [w.capitalize() for w in words[:5]]
    label = " ".join(title_words) + (" Rule" if not any("rule" in w.lower() or "skill" in w.lower() for w in words[:5]) else "")
    if len(label.strip()) < 5:
        label = "Custom Accounting Discrepancy Rule"

    return SkillOut(
        skill_key=f"rule__{slug}",
        skill_label=label,
        skill_description=f"Automated verification rule generated from user specification: {cleaned[:120]}...",
        prompt_injection=(
            f"### Accounting Rule Directive: {label}\n"
            f"1. **Core Verification Objective**: {cleaned}\n"
            f"2. **Variance Analysis**: Flag any journal line, subledger entry, or counterparty payout that fails to satisfy these criteria.\n"
            f"3. **Proposed Action**: Generate an explicit reconciliation resolution item with audit memo and supporting calculation."
        ),
        source="remote",
    )


async def generate_skill_with_ai(prompt: str, provider_name: str = "anthropic") -> SkillOut:
    """Generate a structured reconciliation skill/rule using Claude or Grok with robust fallback."""
    provider_enum = ProviderName.GROK if provider_name.lower() == "grok" else ProviderName.ANTHROPIC

    system_prompt = (
        "You are CloseRoom's Lead Accounting Systems Architect & Financial Controls Director. "
        "Transform the user's intent into a structured, production-ready reconciliation rule/skill "
        "to be injected into autonomous AI accounting agents during financial close cycles.\n\n"
        "Return a valid, parseable JSON object with EXACTLY these keys:\n"
        '- "skillLabel": string (concise, professional Title Case rule name, 3-7 words, e.g. "Stripe Fee & Settlement Variance Auditor")\n'
        '- "skillKey": string (deterministic snake_case slug strictly prefixed with "rule__", e.g. "rule__stripe_fee_settlement_auditor")\n'
        '- "skillDescription": string (1-2 clear, informative sentences detailing the accounting control objective, reconciliation scope, and when agents should apply it)\n'
        '- "promptInjection": string (rigorous, step-by-step instructions for the LLM reconciliation agent covering: '
        '1. Objective & Scope, 2. Matching Criteria & Variance Formulas, 3. Discrepancy Thresholds & Materiality, and 4. Proposed Adjusting Journal Entry format [DR/CR Account, Memo])\n'
        '- "source": "remote"\n\n'
        "CRITICAL: Return ONLY raw, valid JSON. Do not include markdown code block backticks (```json), commentary, or extra text."
    )

    try:
        provider = get_provider(provider_enum, settings)
        messages = [
            ChatMessage(
                role=ChatRole.USER,
                content=f"Generate a reconciliation skill/rule based on this description:\n\n{prompt.strip()}",
            )
        ]

        full_response = ""
        async for chunk in provider.stream_chat(messages, system_prompt=system_prompt):
            full_response += chunk

        # Clean any potential markdown code blocks
        clean_json = full_response.strip()
        if clean_json.startswith("```"):
            clean_json = re.sub(r"^```(?:json)?\s*", "", clean_json)
            clean_json = re.sub(r"\s*```$", "", clean_json)

        parsed = json.loads(clean_json.strip())

        skill_key = parsed.get("skillKey") or parsed.get("skill_key") or "rule__custom_ai_skill"
        if not skill_key.startswith("rule__"):
            skill_key = f"rule__{skill_key.replace(' ', '_').lower()}"

        return SkillOut(
            skill_key=skill_key,
            skill_label=parsed.get("skillLabel") or parsed.get("skill_label") or "Custom Accounting Rule",
            skill_description=parsed.get("skillDescription") or parsed.get("skill_description") or "",
            prompt_injection=parsed.get("promptInjection") or parsed.get("prompt_injection") or prompt,
            source=parsed.get("source") or "remote",
        )
    except Exception:
        # Fallback cleanly to synthesized rule if external API key is unconfigured or rate limited
        return _fallback_generate_skill(prompt)

