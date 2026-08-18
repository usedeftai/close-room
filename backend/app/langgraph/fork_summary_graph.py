"""LangGraph fork summarisation graph.

When an analyst forks a reconciliation session, this graph generates a concise
handoff summary from the source session's event history. The summary is injected
as the first message in the new (forked) session so the analyst knows what the
prior session found.

Graph topology (single node):

  [summarise] → END

The graph is intentionally minimal — a single node that calls the LLM with the
formatted event history. The StateGraph scaffolding makes it easy to extend later
(e.g., add a node that pulls current GL data alongside the summary).
"""
from __future__ import annotations

from typing import TypedDict

from langgraph.graph import END, StateGraph

from app.llm.base import ChatMessage, ChatRole


# ---------------------------------------------------------------------------
# State definition
# ---------------------------------------------------------------------------

class ForkSummaryState(TypedDict):
    """State passed through the fork summary graph."""
    # Input: formatted chat history from source session events
    history_text: str
    # Input: the agent's configured provider name (e.g. "anthropic")
    provider_name: str
    # Input: the agent's system_prompt (used as base for the summary call)
    agent_system_prompt: str
    # Output: generated summary text (set by the summarise node)
    summary: str


# ---------------------------------------------------------------------------
# Nodes
# ---------------------------------------------------------------------------

_SUMMARY_INSTRUCTION = (
    "You are reviewing a completed reconciliation session. "
    "Based on the conversation history below, write a concise handoff summary (3–6 sentences) "
    "covering: (1) the key findings or root cause identified, "
    "(2) any adjusting journal entries proposed, "
    "(3) any open questions or items still unresolved. "
    "Be specific — include account names, amounts, and period references where available. "
    "Do NOT repeat the full conversation; synthesise it.\n\n"
    "CONVERSATION HISTORY:\n"
)


async def _summarise_node(state: ForkSummaryState, *, provider) -> dict:
    """Call the LLM provider to produce a session summary."""
    prompt = _SUMMARY_INSTRUCTION + state["history_text"]
    system = state["agent_system_prompt"] or (
        "You are a reconciliation assistant helping summarise a prior session for handoff."
    )

    messages = [ChatMessage(role=ChatRole.USER, content=prompt)]
    summary_chunks: list[str] = []
    async for chunk in provider.stream_chat(messages, system_prompt=system):
        summary_chunks.append(chunk)

    return {"summary": "".join(summary_chunks)}


# ---------------------------------------------------------------------------
# Graph builder
# ---------------------------------------------------------------------------

def build_fork_summary_graph(provider):
    """Build and compile the fork summary graph, bound to the given LLM provider.

    Args:
        provider: An instance of BaseLLMProvider (AnthropicProvider or GrokProvider).

    Returns:
        A compiled LangGraph graph that accepts ForkSummaryState and returns
        {'summary': str}.
    """
    async def summarise_node(state: ForkSummaryState) -> dict:
        return await _summarise_node(state, provider=provider)

    graph = StateGraph(ForkSummaryState)
    graph.add_node("summarise", summarise_node)
    graph.set_entry_point("summarise")
    graph.add_edge("summarise", END)
    return graph.compile()


# ---------------------------------------------------------------------------
# Public helper: format session events into history text
# ---------------------------------------------------------------------------

def format_events_as_history(events: list) -> str:
    """Convert a list of session event ORM objects into a plain-text chat transcript.

    Only CHAT_MESSAGE_SENT and CHAT_MESSAGE_RECEIVED events are included.
    """
    from app.constants.events import SessionEventType
    from app.constants.actors import ActorType

    lines: list[str] = []
    for event in events:
        if event.event_type == SessionEventType.CHAT_MESSAGE_SENT:
            content = event.payload.get("content", "")
            if content:
                lines.append(f"Analyst: {content}")
        elif event.event_type == SessionEventType.CHAT_MESSAGE_RECEIVED:
            content = event.payload.get("content", "")
            if content:
                lines.append(f"Agent: {content}")

    return "\n".join(lines) if lines else "(No conversation recorded in this session.)"
