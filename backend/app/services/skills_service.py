"""Skills registry service.

Merges built-in skills (hard-coded) with remote skills fetched from the LangChain Hub
public API (https://api.hub.langchain.com). Remote results are cached in-process for
REMOTE_CACHE_TTL_SECONDS to avoid hammering the external API during demos.
"""
import time
from typing import Any

import httpx

from app.constants.skills import BUILTIN_SKILLS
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
    """Register a new custom skill in memory."""
    skill = SkillOut(
        skill_key=payload.skill_key,
        skill_label=payload.skill_label,
        skill_description=payload.skill_description or "",
        prompt_injection=payload.prompt_injection or "",
        source=payload.source or "remote",
    )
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
