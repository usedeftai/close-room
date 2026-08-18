"""Unit tests for Sub-task 5: LangGraph fork summarisation graph."""
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.langgraph.fork_summary_graph import format_events_as_history


# ---------------------------------------------------------------------------
# format_events_as_history
# ---------------------------------------------------------------------------

class TestFormatEventsAsHistory:
    def _make_event(self, event_type_str, payload):
        from app.constants.events import SessionEventType
        return SimpleNamespace(
            event_type=SessionEventType(event_type_str),
            payload=payload,
        )

    def test_empty_events_returns_placeholder(self):
        result = format_events_as_history([])
        assert "(No conversation recorded" in result

    def test_chat_sent_included_as_analyst(self):
        event = self._make_event("chat_message_sent", {"content": "What is the variance?"})
        result = format_events_as_history([event])
        assert "Analyst: What is the variance?" in result

    def test_chat_received_included_as_agent(self):
        event = self._make_event("chat_message_received", {"content": "The variance is $500."})
        result = format_events_as_history([event])
        assert "Agent: The variance is $500." in result

    def test_non_chat_events_excluded(self):
        event = self._make_event("status_changed", {"from": "in_progress", "to": "ready_for_review"})
        result = format_events_as_history([event])
        assert "status" not in result.lower() or "(No conversation" in result

    def test_mixed_events_ordered(self):
        events = [
            self._make_event("chat_message_sent", {"content": "Q1"}),
            self._make_event("status_changed", {"from": "a", "to": "b"}),
            self._make_event("chat_message_received", {"content": "A1"}),
        ]
        result = format_events_as_history(events)
        assert result.index("Analyst: Q1") < result.index("Agent: A1")

    def test_empty_content_lines_skipped(self):
        events = [
            self._make_event("chat_message_sent", {"content": ""}),
            self._make_event("chat_message_received", {"content": "Response."}),
        ]
        result = format_events_as_history(events)
        assert "Analyst:" not in result  # Empty content skipped
        assert "Agent: Response." in result


# ---------------------------------------------------------------------------
# build_fork_summary_graph — graph compilation
# ---------------------------------------------------------------------------

class TestBuildForkSummaryGraph:
    def test_graph_compiles(self):
        from app.langgraph.fork_summary_graph import build_fork_summary_graph

        mock_provider = MagicMock()
        graph = build_fork_summary_graph(mock_provider)
        # Compiled graph has an ainvoke method
        assert hasattr(graph, "ainvoke")

    @pytest.mark.asyncio
    async def test_graph_produces_summary(self):
        from app.langgraph.fork_summary_graph import build_fork_summary_graph

        async def mock_stream(messages, *, system_prompt=None):
            yield "The session found a $300 variance in account 1200."

        mock_provider = MagicMock()
        mock_provider.stream_chat = mock_stream

        graph = build_fork_summary_graph(mock_provider)
        result = await graph.ainvoke({
            "history_text": "Analyst: What is the issue?\nAgent: There is a $300 variance.",
            "provider_name": "anthropic",
            "agent_system_prompt": "You are a reconciliation assistant.",
            "summary": "",
        })

        assert "summary" in result
        assert "$300" in result["summary"]

    @pytest.mark.asyncio
    async def test_summary_instruction_prefix_applied(self):
        """The SUMMARY_INSTRUCTION prompt is prepended to the history text."""
        from app.langgraph.fork_summary_graph import build_fork_summary_graph, _SUMMARY_INSTRUCTION

        received_prompts = []

        async def capture_stream(messages, *, system_prompt=None):
            received_prompts.extend([m.content for m in messages])
            yield "summary here"

        mock_provider = MagicMock()
        mock_provider.stream_chat = capture_stream

        graph = build_fork_summary_graph(mock_provider)
        await graph.ainvoke({
            "history_text": "Analyst: test",
            "provider_name": "anthropic",
            "agent_system_prompt": "",
            "summary": "",
        })

        assert len(received_prompts) == 1
        assert _SUMMARY_INSTRUCTION.strip()[:20] in received_prompts[0]
        assert "Analyst: test" in received_prompts[0]
