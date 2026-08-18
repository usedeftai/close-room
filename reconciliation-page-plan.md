# Reconciliation Page — Implementation Plan

**Goal:** Build the full Reconciliation feature: agents CRUD (with skills and system prompt templates),
the live board, per-session thread view (with persisted chat, join/fork/correct via LangGraph), and
a WebSocket layer for real-time presence updates.

**Scope:** MVP demo — single-entity, single-org. Covers Stories 1–5 from the PRD.
Story 6 (audit export) is explicitly out of this plan.

**Approach:**
- Add `/reconciliation` route (live board) and `/reconciliation/sessions/:sessionId` (thread view).
- Add `/agents` route for agent management (all roles can create/manage agents).
- Extend the backend with new DB models, API routes, a WebSocket endpoint, and LangGraph orchestration.
- Wire SSE chat into each session so messages are persisted to `reconciliation_session_events`.
- Use the existing shadcn/ui + Tailwind + React Query patterns throughout.
- Use LangGraph to generate the fork-context summary (one-shot summarisation graph).

> **Naming convention:** all new symbols, table names, and UI labels use the full word
> "reconciliation" — never the abbreviation "recon" — unless it already exists in the codebase.

---

## Sub-tasks

---

### Sub-task 1 — Database: Agents Table, Skills Table, and Migration

**Intent**
Analysts need a persistent "agent" entity — a named, reusable LLM configuration (name, provider,
system prompt chosen from a template or written from scratch). Agents can also carry a set of
**skills** — capability tags that are stored locally and used to shape agent behaviour. This is the
foundation for all downstream features.

**Expected Outcomes**
- New `reconciliation_agents` table: `id` (UUID PK), `org_id`, `created_by_user_id`, `name`,
  `provider` (anthropic | grok), `system_prompt`, `created_at`.
- New `reconciliation_agent_skills` join table: `id`, `agent_id` (FK), `skill_key` (string),
  `skill_label` (string), `skill_description` (string), `created_at`.
  - Stores the skills the agent owner chose; `skill_key` is the canonical identifier used
    to inject skill instructions into the system prompt at runtime.
- SQLAlchemy `ReconciliationAgent` and `ReconciliationAgentSkill` ORM models added.
- `ReconciliationSession` gains a nullable `agent_id` FK to `reconciliation_agents`.
- Pydantic schemas for agent + skills create/read added.
- Alembic migration `0002_add_reconciliation_agents.py` created.

**Todo List**
1. Create `backend/app/models/reconciliation_agent.py` with `ReconciliationAgent` ORM model
   using existing `UUIDPKMixin` and `TimestampMixin`.
2. Create `backend/app/models/reconciliation_agent_skill.py` with `ReconciliationAgentSkill`
   ORM model (FK to `reconciliation_agents.id`).
3. Add nullable `agent_id` FK column (`reconciliation_agents.id`) to the existing
   `ReconciliationSession` model in `backend/app/models/recon_session.py`.
4. Export both new models from `backend/app/models/__init__.py`.
5. Create `backend/app/schemas/reconciliation_agent.py`:
   - `ReconciliationAgentSkillCreate` (skill_key, skill_label, skill_description)
   - `ReconciliationAgentSkillOut`
   - `ReconciliationAgentCreate` (name, provider, system_prompt, skills: list)
   - `ReconciliationAgentOut` (includes nested `skills: list[ReconciliationAgentSkillOut]`)
6. Write Alembic migration `0002_add_reconciliation_agents.py`:
   - Create `reconciliation_agents` table.
   - Create `reconciliation_agent_skills` table with FK.
   - Add `agent_id` nullable column to `recon_sessions` with FK constraint.

**Relevant Context**
- `backend/app/models/recon_session.py` — add `agent_id` FK here.
- `backend/app/models/base.py` — use `UUIDPKMixin`, `TimestampMixin`.
- `backend/alembic/versions/0001_initial_schema.py` — migration style reference.
- `backend/app/constants/llm.py` — `ProviderName` enum to reuse for the `provider` column.

**Status:** [x] done

---

### Sub-task 2 — Backend: Skills Registry (Local + Remote Fetch)

**Intent**
When building an agent, analysts choose skills from a list. Skills have two sources:
1. **Built-in skills** — a curated hard-coded list defined in the backend (e.g., "Variance Analysis",
   "Intercompany Reconciliation", "Journal Entry Review"). These are always available.
2. **Remote skills** — fetched from a public skills/tools registry API so analysts can discover
   additional capabilities. For MVP, use the **LangChain Hub** public API (`https://api.hub.langchain.com`)
   which exposes searchable prompts/tools that can act as skill definitions.

Each skill has a `skill_key`, a `skill_label`, a `skill_description`, and a
`prompt_injection` string — the instruction text that gets appended to the agent's system prompt
at runtime when that skill is active.

**Expected Outcomes**
- `GET /skills` — returns the union of built-in skills and (cached) remote skills.
  - Query param `?search=` filters by label/description substring.
  - Remote results are fetched from LangChain Hub's public search endpoint and cached in-process
    for 10 minutes (avoid hammering the external API during demos).
- Built-in skills list defined in `backend/app/constants/skills.py` (at least 6 entries covering
  the most common close-week tasks: variance analysis, intercompany, accruals, prepaid amortisation,
  bank reconciliation, journal entry review).
- `SkillOut` Pydantic schema: `skill_key`, `skill_label`, `skill_description`, `source`
  (built_in | remote), `prompt_injection`.

**Todo List**
1. Create `backend/app/constants/skills.py` — define `BUILTIN_SKILLS: list[dict]` with at least
   6 entries, each with `skill_key`, `skill_label`, `skill_description`, `prompt_injection`.
2. Create `backend/app/schemas/skill.py` — `SkillOut` schema.
3. Create `backend/app/services/skills_service.py`:
   - `get_builtin_skills()` — returns the constant list.
   - `search_remote_skills(query: str)` — calls LangChain Hub public API
     (`GET https://api.hub.langchain.com/repos/?limit=20&query={query}`) via `httpx.AsyncClient`,
     maps results to `SkillOut`, caches with a 10-minute in-process TTL dict.
   - `list_skills(search: str | None)` — merges both sources, filters by search term.
4. Create `backend/app/routers/skills.py` — `GET /skills` endpoint, no auth required
   (public catalogue; agent creation itself is auth-gated).
5. Register the router in `backend/main.py`.
6. Add route constant to `backend/app/constants/routes.py`.

**Relevant Context**
- `backend/pyproject.toml` — `httpx` is already a dependency; use it for the remote fetch.
- `backend/app/services/email_service.py` — reference for how services make external HTTP calls.
- LangChain Hub public API: `https://api.hub.langchain.com/repos/?limit=20&query=finance`
  (no API key required for public read; verify response shape before implementing the mapping).

**Status:** [x] done

---

### Sub-task 3 — Backend: Agents API (CRUD)

**Intent**
Expose REST endpoints so the frontend can create, list, and delete agents.
All roles (ANALYST, REVIEWER, CONTROLLER) can create and manage their own agents.
Any org member can read all agents (needed for fork and assign). Only the creating user or a
controller can delete an agent.

**Expected Outcomes**
- `GET /agents` — list all agents for the authenticated user's org, with nested skills.
- `POST /agents` — create a new agent with name, provider, system_prompt, and a list of
  chosen skill keys. Skills are resolved from the skills registry and stored in
  `reconciliation_agent_skills`.
- `DELETE /agents/:id` — delete agent + its skills (owner or controller only).

**Todo List**
1. Create `backend/app/routers/agents.py` with the three endpoints.
2. Create `backend/app/services/agent_service.py`:
   - `list_agents(org_id)` — query with joined skills.
   - `create_agent(db, user, payload)` — insert agent row, then insert skill rows.
   - `delete_agent(db, user, agent_id)` — enforce owner-or-controller guard.
3. Register the router in `backend/main.py`.
4. Add `agents` route constants to `backend/app/constants/routes.py`.

**Relevant Context**
- `backend/app/routers/recon_sessions.py` — follow same org-scope pattern.
- `backend/app/core/deps.py` — `get_current_user`; do NOT use `require_role` here since all
  roles are permitted to create — handle the delete guard in the service layer instead.
- `backend/app/schemas/reconciliation_agent.py` — created in Sub-task 1.

**Status:** [x] done

---

### Sub-task 4 — Backend: Reconciliation Sessions Extensions

**Intent**
Three extensions to the existing `recon_sessions` router:
1. Assign an agent to a session.
2. Change session status (anyone → "ready_for_review"; only CONTROLLER → "certified").
3. Expose the full persisted event history for a session (so reviewers can reconstruct
   the entire chat thread without being present during the original session).
Additionally, fix the chat router so the human's message text is actually stored in
`session_events`, and make the chat router inject the agent's skills into the system prompt
at runtime.

**Expected Outcomes**
- `PATCH /reconcilation-sessions/:id/agent` — sets `agent_id`, returns updated session.
- `PATCH /reconcilation-sessions/:id/status` — advances status; CONTROLLER required for `certified`
  transition; any authenticated user can set `ready_for_review` or lower.
- `GET /reconcilation-sessions/:id/events` — returns ordered `session_events` for the session.
- `SessionEventOut` Pydantic schema added.
- `CHAT_MESSAGE_SENT` event payload now includes `{ "content": "<user text>", "provider": "..." }`.
- When `/chat/stream` is called with a `recon_session_id`, the backend looks up the session's
  agent, composes the effective system prompt as:
  `agent.system_prompt + "\n\n" + joined skill prompt_injections`, and passes that to the LLM
  instead of the global `RECON_ASSIST_SYSTEM_PROMPT`.

**Todo List**
1. Add `PATCH /reconcilation-sessions/{session_id}/agent` endpoint to `recon_sessions.py`.
2. Add `PATCH /reconcilation-sessions/{session_id}/status` endpoint with role-based status guard.
3. Add `GET /reconcilation-sessions/{session_id}/events` endpoint.
4. Add `SessionEventOut` schema to `backend/app/schemas/session_event.py`.
5. Fix `CHAT_MESSAGE_SENT` payload in `backend/app/routers/chat.py` to include `content`.
6. In `/chat/stream`, when `recon_session_id` is present: load session → load agent + skills →
   build composed system prompt → pass to provider instead of the global constant.
7. Add new route constants to `backend/app/constants/routes.py`.

**Relevant Context**
- `backend/app/routers/recon_sessions.py` — add all three new endpoints here.
- `backend/app/routers/chat.py` — fix payload + add agent system prompt resolution.
- `backend/app/models/session_event.py` — the model being read for the events endpoint.
- `backend/app/constants/skills.py` — `BUILTIN_SKILLS` list provides `prompt_injection` strings.
- `backend/app/core/deps.py` — `get_current_user` for the status endpoint guard.

**Status:** [x] done

---

### Sub-task 5 — Backend: LangGraph Fork Summarisation Graph

**Intent**
When an analyst forks a session, the new session is pre-loaded with an AI-generated summary of
what the original session found — the root cause, proposed entries, and any corrections. LangGraph
is used (rather than a raw LLM call) so the summarisation is a structured, reproducible graph that
can be extended later (e.g., to pull in rule engine context or GL data alongside the summary).

**Expected Outcomes**
- `langgraph` added to `backend/pyproject.toml` dependencies.
- `backend/app/langgraph/fork_summary_graph.py` — a single-node LangGraph graph:
  - Input state: `{ events: list[SessionEvent], agent: ReconciliationAgent }`.
  - Node `summarise`: calls the agent's LLM provider with the session's chat history formatted as
    a prompt asking for a concise handoff summary (key findings, proposed adjusting entries,
    open questions).
  - Returns `{ summary: str }`.
- `POST /reconcilation-sessions/:id/fork` backend endpoint:
  1. Load source session + its events + its agent.
  2. Run `fork_summary_graph` to get a summary string.
  3. Create a new `ReconciliationSession` copying the `agent_id`.
  4. Write a `FORK_CREATED` `SessionEvent` on the source session (payload: `{ "forked_to": new_id }`).
  5. Write a `FORK_CONTEXT` `SessionEvent` on the new session as the first event
     (payload: `{ "forked_from": source_id, "summary": summary_text }`).
  6. Return the new session object.
- `FORK_CREATED` and `FORK_CONTEXT` added to `SessionEventType` enum.
- `STATUS_CHANGED` added to `SessionEventType` enum (for the status patch endpoint).

**Todo List**
1. Add `langgraph` to `backend/pyproject.toml`.
2. Create `backend/app/langgraph/` package (`__init__.py`).
3. Create `backend/app/langgraph/fork_summary_graph.py` with the summarisation graph.
4. Add `FORK_CREATED`, `FORK_CONTEXT`, `STATUS_CHANGED` to `SessionEventType` in
   `backend/app/constants/events.py`.
5. Export the new event types from `backend/app/constants/__init__.py`.
6. Add `POST /reconcilation-sessions/{session_id}/fork` to `backend/app/routers/recon_sessions.py`,
   calling the LangGraph graph and creating the new session + events.
7. Add route constant to `backend/app/constants/routes.py`.

**Relevant Context**
- `backend/app/constants/events.py` — add new `SessionEventType` variants.
- `backend/app/constants/__init__.py` — re-export.
- `backend/app/llm/factory.py` — `get_provider()` reused inside the LangGraph node to call
  the agent's configured provider.
- `backend/app/services/session_event_service.py` — `record_event()` for writing fork events.
- LangGraph pattern: `StateGraph` with typed state dict; `graph.add_node()`, `graph.set_entry_point()`,
  `graph.compile()`. The compiled graph is invoked with `.ainvoke(state)`.

**Status:** [x] done

---

### Sub-task 6 — Backend: WebSocket Presence Endpoint

**Intent**
The live board needs ≤5s real-time updates when any analyst opens/leaves a session or a session's
status changes. A single WebSocket endpoint broadcasts these events org-wide to all connected clients.

**Expected Outcomes**
- `WS /ws/presence` authenticates via the JWT cookie on the upgrade request, then:
  - Sends a `presence_snapshot` frame on connect (all currently active sessions in the org, with
    which users are active in each).
  - Broadcasts `session_updated` frames to all org connections when any session's status, agent,
    or active user list changes.
  - Handles client disconnect cleanly (removes from active set, broadcasts departure).
- `ConnectionManager` in `backend/app/ws/manager.py` — in-memory dict keyed by `org_id → set[WebSocket]`
  sufficient for MVP single-process deployment.
- Session mutation endpoints from Sub-tasks 4 and 5 call `manager.broadcast_to_org()` after
  every state change.

**Todo List**
1. Create `backend/app/ws/` package (`__init__.py`).
2. Create `backend/app/ws/manager.py` — `ConnectionManager` class with `connect()`,
   `disconnect()`, `broadcast_to_org(org_id, event_type, payload)`.
3. Create `backend/app/routers/ws.py` — `WS /ws/presence` endpoint:
   - Parse JWT from the `access_token` cookie on upgrade (using existing `verify_token()` from
     `backend/app/core/security.py`).
   - Register the connection in `ConnectionManager`.
   - On receive: handle `heartbeat` and `join_session` / `leave_session` client messages
     (updates the in-memory presence dict and broadcasts to org).
   - On disconnect: clean up and broadcast.
4. Register the WS router in `backend/main.py`.
5. Import and call `manager.broadcast_to_org()` in:
   - `PATCH /reconcilation-sessions/:id/agent`
   - `PATCH /reconcilation-sessions/:id/status`
   - `POST /reconcilation-sessions/:id/fork` (broadcasts that a new session was created)

**Relevant Context**
- `backend/app/core/security.py` — `verify_token()` to authenticate on WS upgrade.
- `backend/app/core/cookies.py` — how to read the cookie from the request on upgrade.
- TRD §3: "Presence data is high-write, low-durability-need — a good candidate to move to Redis
  in v1.1."

**Status:** [x] done

---

### Sub-task 7 — Frontend: Routes, Nav, and Agents Page

**Intent**
Wire up the two new routes (`/reconciliation` and `/agents`), enable the sidebar nav item for
Reconciliation (currently `path: null`), and build the Agents management page where any user
creates named, configured LLM agents with a chosen system prompt template and selected skills.

**Expected Outcomes**
- `/reconciliation` route renders `ReconciliationPage` (live board — Sub-task 8).
- `/reconciliation/sessions/:sessionId` route renders `ReconciliationSessionPage` (Sub-task 9).
- `/agents` route renders `AgentsPage`.
- Sidebar "Reconciliation" nav item is enabled; a new "Agents" nav item is added.
- `AgentsPage` shows a list of org agents (name, provider badge, skills chips, system prompt
  preview) with a "New Agent" button.
- **New Agent sheet** — a multi-step form:
  1. **Name + Provider** — text input for name, segmented control for Anthropic / Grok.
  2. **System Prompt** — user picks from a set of built-in templates (e.g. "General Reconciliation
     Assistant", "Variance Analyst", "Intercompany Specialist", "Accruals & Prepaids") displayed
     as selectable cards; selecting a card populates a textarea they can then freely edit.
     There is also a "Start from scratch" option that opens a blank textarea.
  3. **Skills** — a searchable list of skills (loaded from `GET /skills`) shown as toggleable cards
     with label, description, and source badge (Built-in / Remote). Selected skills are shown as
     chips at the top of the panel.
  - "Create Agent" button is only enabled when name and system prompt are non-empty.
- Delete button (with confirmation dialog) visible to the agent owner and controllers.

**Todo List**
1. Add `reconciliation`, `reconciliationSession`, and `agents` to
   `frontend/src/constants/routes.ts`.
2. Add `agents` and `skills` API route constants to `API_ROUTES` in `routes.ts`.
3. Create `frontend/src/api/agents/types.ts` — `ReconciliationAgent`, `ReconciliationAgentSkill`,
   `ReconciliationAgentCreate`, `Skill` types.
4. Create `frontend/src/api/agents/endpoints.ts` — `listAgents`, `createAgent`, `deleteAgent`.
5. Create `frontend/src/api/skills/endpoints.ts` — `listSkills(search?)`.
6. Add React Query hooks in `frontend/src/queries/agents.ts` and `frontend/src/queries/skills.ts`.
7. Add query keys to `frontend/src/constants/queryKeys.ts`.
8. Create `frontend/src/constants/agentTemplates.ts` — array of template objects:
   `{ key, label, description, systemPrompt }` for the 4 built-in templates plus
   `{ key: 'scratch', label: 'Start from scratch', systemPrompt: '' }`.
9. Create `frontend/src/pages/agents/AgentsPage.tsx` — agent list page.
10. Create `frontend/src/components/agents/NewAgentSheet.tsx` — multi-step sheet form.
11. Create `frontend/src/components/agents/SystemPromptTemplateCard.tsx` — selectable template card.
12. Create `frontend/src/components/agents/SkillPickerPanel.tsx` — searchable skills list with
    toggle cards.
13. Update `frontend/src/constants/navItems.tsx` — enable Reconciliation path, add Agents item.
14. Register all three new routes in `frontend/src/routing/AppRoutes.tsx` with `ProtectedRoute`.
15. Create placeholder `ReconciliationPage` and `ReconciliationSessionPage` (filled in Sub-tasks 8–9).

**Relevant Context**
- `frontend/src/components/ui/sheet.tsx` — sheet for the new-agent form (same pattern as chat-panel).
- `frontend/src/pages/members/MembersPage.tsx` — follow the page layout pattern.
- `frontend/src/api/members/endpoints.ts` — API call pattern to follow.
- `frontend/src/components/ui/tabs.tsx` — use Tabs for the multi-step sheet navigation.

**Status:** [x] done

---

### Sub-task 8 — Frontend: Reconciliation Live Board Page

**Intent**
The primary reconciliation view — a live board showing every GL account's session status across
the org. Analysts see all accounts with their own accounts visually highlighted. Controllers see
the same view with no highlighting distinction. Real-time updates come via the WebSocket from
Sub-task 6.

**Expected Outcomes**
- `ReconciliationPage` at `/reconciliation` renders a board of all reconciliation sessions in the
  current open close cycle.
- Each row shows: account name, account type, owner name (bolded/highlighted for current user),
  status badge, assigned agent name + provider chip (or "No agent"), active-presence dots
  (initials of who is currently in the session), last activity timestamp.
- Clicking a row navigates to `/reconciliation/sessions/:sessionId`.
- An "Assign Agent" button on each row opens a popover listing org agents; selecting one calls
  `PATCH /reconcilation-sessions/:id/agent`.
- A `usePresenceSocket` hook manages the WebSocket connection: on `session_updated` events it
  calls `queryClient.invalidateQueries` for the reconciliation sessions query, triggering a
  re-fetch within ≤5s.
- Presence state (who is active in which session) is kept in the hook's local state and used to
  render the presence dots without a full re-fetch.

**Todo List**
1. Create `frontend/src/hooks/usePresenceSocket.ts` — WebSocket hook that:
   - Opens `ws://.../ws/presence` with credentials.
   - Parses `presence_snapshot` and `session_updated` JSON frames.
   - Returns `{ presenceMap: Record<sessionId, User[]>, isConnected }`.
   - Calls `queryClient.invalidateQueries` on `session_updated` events.
2. Add reconcilation-sessions route constants to `API_ROUTES` in `routes.ts`.
3. Create `frontend/src/api/reconSessions/types.ts` —
   `ReconciliationSession`, `ReconciliationSessionEvent` types.
4. Create `frontend/src/api/reconSessions/endpoints.ts` —
   `listReconciliationSessions`, `getReconciliationSession`, `assignAgent`.
5. Add React Query hooks in `frontend/src/queries/reconSessions.ts`.
6. Add query keys to `frontend/src/constants/queryKeys.ts`.
7. Create `frontend/src/pages/reconciliation/ReconciliationPage.tsx`:
   - Calls `useReconciliationSessionsQuery()`.
   - Calls `usePresenceSocket()`.
   - Renders `ReconciliationBoard`.
8. Create `frontend/src/components/reconciliation/ReconciliationBoard.tsx` — filterable +
   sortable table; each row is a `ReconciliationBoardRow`.
9. Create `frontend/src/components/reconciliation/ReconciliationBoardRow.tsx` — row with
   presence dot(s), status badge, assign-agent popover link.
10. Create `frontend/src/components/reconciliation/AssignAgentPopover.tsx` — lists org agents,
    calls `assignAgent` mutation on select.

**Relevant Context**
- `frontend/src/components/dashboard/accounts-data-table.tsx` — reuse table/badge/sort patterns.
- `frontend/src/constants/reconStatus.ts` — status labels + badge variants already defined.
- `frontend/src/hooks/useSSEStream.ts` — reference for wrapping browser streaming APIs in hooks.
- `frontend/src/api/client.ts` — base fetch wrapper; the WebSocket requires native `WebSocket`,
  not this client.

**Status:** [x] done

---

### Sub-task 9 — Frontend: Reconciliation Session Thread View

**Intent**
The per-session thread view where the analyst chats with their assigned agent, sees the full
persisted message history (so reviewers joining later can read everything), and where fork /
status-advance / reviewer-presence actions are surfaced.

**Expected Outcomes**
- `ReconciliationSessionPage` at `/reconciliation/sessions/:sessionId` shows:
  - **Left sidebar**: account name, owner, status badge with action buttons, assigned agent name +
    provider chip, skills chips, fork button.
  - **Main panel**: full chat thread loaded from `GET /reconcilation-sessions/:id/events`, reconstructed
    from `CHAT_MESSAGE_SENT` and `CHAT_MESSAGE_RECEIVED` events. Rendered with the existing
    `ChatMessageList` component style (agent messages left, human messages right).
  - **`FORK_CONTEXT` event** rendered as a distinct callout card at the top of the thread
    ("Forked from session X — AI Summary: ...") so analysts know where the context came from.
  - **Input bar**: sends new messages via `/chat/stream` SSE with `recon_session_id` set.
    Messages append optimistically. The session's agent config drives the system prompt on the backend.
  - **Status action buttons**:
    - Any authenticated user: "Mark Ready for Review" (only shown when status is `in_progress`
      or `flagged`).
    - Controller only: "Certify" (only shown when status is `ready_for_review`).
  - **Reviewer presence banner**: if another user is active in this session (from `usePresenceSocket`
    presence data), a subtle top-of-panel banner shows "Jane (Reviewer) is observing this session."
- **Fork button**: opens `ForkSessionDialog` — shows a loading state while LangGraph generates the
  summary, then confirms with the user before calling `POST /reconcilation-sessions/:id/fork`.
  On success, navigates to the new forked session.

**Todo List**
1. Add `getReconciliationSessionEvents` endpoint to `frontend/src/api/reconSessions/endpoints.ts`.
2. Add `useReconciliationSessionEventsQuery(sessionId)` hook to `reconSessions.ts`.
3. Create `frontend/src/pages/reconciliation/ReconciliationSessionPage.tsx`:
   - Load session + events data.
   - Reconstruct `ChatMessage[]` from events.
   - Render `ReconciliationSessionSidebar` + `ReconciliationSessionThreadView`.
4. Create `frontend/src/components/reconciliation/ReconciliationSessionThreadView.tsx`:
   - Renders `ChatMessageList` with history from events.
   - `FORK_CONTEXT` events rendered as a special callout card (not a regular chat bubble).
   - SSE chat input bar, wired to the existing `useSSEStream` hook.
   - On stream completion, calls `queryClient.invalidateQueries` for the events query so the new
     message appears in the persisted thread on next fetch.
5. Create `frontend/src/components/reconciliation/ReconciliationSessionSidebar.tsx`:
   - Metadata display (account, owner, agent, skills chips).
   - Status badge + action buttons (`PATCH /reconcilation-sessions/:id/status`).
   - Fork button that opens `ForkSessionDialog`.
6. Create `frontend/src/components/reconciliation/ForkSessionDialog.tsx`:
   - Trigger: "Fork session" button in sidebar.
   - On open: calls `POST /reconcilation-sessions/:id/fork` (the LangGraph summary generation happens
     server-side; client shows a spinner while the graph runs).
   - On success: display summary text for user confirmation, then navigate to the new session.
7. Add `patchReconciliationSessionStatus` and `forkReconciliationSession` endpoint functions to
   `frontend/src/api/reconSessions/endpoints.ts`.
8. Add reviewer-presence banner to `ReconciliationSessionPage` using `usePresenceSocket` data.

**Relevant Context**
- `frontend/src/components/chat/chat-panel.tsx` — extract and adapt the SSE input bar pattern.
- `frontend/src/hooks/useSSEStream.ts` — used as-is; no changes needed.
- `frontend/src/constants/reconStatus.ts` — status labels already defined.
- `backend/app/constants/events.py` — `FORK_CONTEXT` event type added in Sub-task 5;
  frontend must handle rendering it distinctly in the thread.

**Status:** [x] done

---

## Architecture Overview

```
AgentsPage (/agents)
  └── useAgentsQuery              ← GET /agents
  └── listSkillsQuery             ← GET /skills
  └── NewAgentSheet
       ├── SystemPromptTemplateCard × 5 (4 templates + scratch)
       └── SkillPickerPanel       ← searchable, toggleable skill cards
  └── deleteAgent                 ← DELETE /agents/:id

ReconciliationPage (/reconciliation)
  └── useReconciliationSessionsQuery   ← GET /reconcilation-sessions
  └── usePresenceSocket                ← WS /ws/presence
       └── on session_updated → invalidateQueries
  └── ReconciliationBoard
       └── ReconciliationBoardRow × N
            └── AssignAgentPopover    ← PATCH /reconcilation-sessions/:id/agent

ReconciliationSessionPage (/reconciliation/sessions/:id)
  └── useReconciliationSessionQuery    ← GET /reconcilation-sessions/:id
  └── useReconciliationSessionEventsQuery ← GET /reconcilation-sessions/:id/events
  └── usePresenceSocket                (shared instance via context or prop)
  └── ReconciliationSessionSidebar
       ├── status buttons              ← PATCH /reconcilation-sessions/:id/status
       └── ForkSessionDialog           ← POST /reconcilation-sessions/:id/fork
            └── LangGraph runs server-side, returns summary text
  └── ReconciliationSessionThreadView
       ├── ChatMessageList (history from events)
       ├── FORK_CONTEXT callout card
       └── SSE chat input              ← POST /chat/stream (with recon_session_id)
```

---

## Key Design Decisions

| Decision | Choice |
|---|---|
| Naming | Full word "reconciliation" everywhere — no "recon" abbreviation in new symbols |
| Agent customisation | Named + configured: name, provider, custom system prompt, skills list; all roles can create |
| System prompt authoring | Template cards (4 presets + scratch) → editable textarea |
| Skills | Built-in list + remote fetch from LangChain Hub public API; stored in `reconciliation_agent_skills` join table; injected into system prompt at runtime |
| Fork summary | LangGraph single-node summarisation graph runs server-side; client shows spinner + confirmation |
| Real-time transport | WebSocket for presence + board updates; SSE stays for LLM streaming |
| Chat persistence | All messages stored in `session_events`; full thread reconstructable by any reviewer |
| Analyst board scope | All org accounts visible; current user's accounts visually highlighted |
| Status transitions | Any authenticated user → `ready_for_review`; CONTROLLER only → `certified` |

---

## Sub-task Dependency Order

```
Sub-task 1  DB models + migration
  ↓
Sub-task 2  Skills registry API
Sub-task 3  Agents CRUD API          (parallel with Sub-task 2)
  ↓
Sub-task 4  Sessions extensions
  ↓
Sub-task 5  LangGraph fork graph
  ↓
Sub-task 6  WebSocket presence
  ↓
Sub-task 7  Frontend: routes + Agents page    (requires Sub-tasks 1–3)
  ↓
Sub-task 8  Frontend: Live board              (requires Sub-tasks 4 + 6 + 7)
  ↓
Sub-task 9  Frontend: Thread view             (requires Sub-tasks 5 + 8)
```

Sub-tasks 1–6 are purely backend and can be fully reviewed before touching the frontend.
Sub-tasks 2 and 3 can be implemented in parallel once Sub-task 1 is merged.
