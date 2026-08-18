"""Unit tests for Sub-task 6: WebSocket ConnectionManager."""
import json
import uuid
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.ws.manager import ConnectionManager


class TestConnectionManager:
    def _mgr(self):
        return ConnectionManager()

    def _ws(self):
        ws = AsyncMock()
        ws.accept = AsyncMock()
        ws.send_text = AsyncMock()
        ws.receive_text = AsyncMock()
        return ws

    @pytest.mark.asyncio
    async def test_connect_accepts_websocket(self):
        mgr = self._mgr()
        ws = self._ws()
        org_id = uuid.uuid4()
        user_id = uuid.uuid4()

        await mgr.connect(ws, org_id=org_id, user_id=user_id)

        ws.accept.assert_called_once()
        assert ws in mgr._connections[org_id]
        assert user_id in mgr._presence[org_id]

    def test_disconnect_removes_connection(self):
        mgr = self._mgr()
        ws = MagicMock()
        org_id = uuid.uuid4()
        user_id = uuid.uuid4()
        mgr._connections[org_id].add(ws)
        mgr._presence[org_id][user_id] = None

        mgr.disconnect(ws, org_id=org_id, user_id=user_id)

        assert ws not in mgr._connections[org_id]
        assert user_id not in mgr._presence[org_id]

    def test_join_session_records_presence(self):
        mgr = self._mgr()
        org_id = uuid.uuid4()
        user_id = uuid.uuid4()
        session_id = uuid.uuid4()
        mgr._presence[org_id][user_id] = None

        mgr.join_session(org_id, user_id, session_id)

        assert mgr._presence[org_id][user_id] == session_id

    def test_leave_session_clears_session(self):
        mgr = self._mgr()
        org_id = uuid.uuid4()
        user_id = uuid.uuid4()
        session_id = uuid.uuid4()
        mgr._presence[org_id][user_id] = session_id

        mgr.leave_session(org_id, user_id)

        assert mgr._presence[org_id][user_id] is None

    def test_presence_snapshot_only_includes_active_sessions(self):
        mgr = self._mgr()
        org_id = uuid.uuid4()
        user1 = uuid.uuid4()
        user2 = uuid.uuid4()
        session_id = uuid.uuid4()
        mgr._presence[org_id][user1] = session_id  # active
        mgr._presence[org_id][user2] = None         # not in any session

        snapshot = mgr.get_presence_snapshot(org_id)

        assert str(session_id) in snapshot
        assert str(user1) in snapshot[str(session_id)]
        assert str(user2) not in snapshot.get(str(session_id), [])

    def test_presence_snapshot_multiple_users_same_session(self):
        mgr = self._mgr()
        org_id = uuid.uuid4()
        session_id = uuid.uuid4()
        users = [uuid.uuid4() for _ in range(3)]
        for u in users:
            mgr._presence[org_id][u] = session_id

        snapshot = mgr.get_presence_snapshot(org_id)

        assert len(snapshot[str(session_id)]) == 3

    @pytest.mark.asyncio
    async def test_broadcast_sends_to_all_org_connections(self):
        mgr = self._mgr()
        org_id = uuid.uuid4()
        ws1 = self._ws()
        ws2 = self._ws()
        mgr._connections[org_id].add(ws1)
        mgr._connections[org_id].add(ws2)

        await mgr.broadcast_to_org(org_id, "session_updated", {"session_id": "abc"})

        ws1.send_text.assert_called_once()
        ws2.send_text.assert_called_once()
        # Verify the JSON frame structure
        frame = json.loads(ws1.send_text.call_args[0][0])
        assert frame["type"] == "session_updated"
        assert frame["payload"]["session_id"] == "abc"

    @pytest.mark.asyncio
    async def test_broadcast_removes_dead_connections(self):
        """Dead connections (send_text raises) should be silently removed."""
        mgr = self._mgr()
        org_id = uuid.uuid4()
        dead_ws = self._ws()
        dead_ws.send_text.side_effect = RuntimeError("connection closed")
        mgr._connections[org_id].add(dead_ws)

        # Should not raise
        await mgr.broadcast_to_org(org_id, "test", {})

        assert dead_ws not in mgr._connections[org_id]

    @pytest.mark.asyncio
    async def test_broadcast_to_empty_org_does_not_raise(self):
        mgr = self._mgr()
        # Should not raise even with no connections
        await mgr.broadcast_to_org(uuid.uuid4(), "test", {})

    def test_disconnect_is_idempotent(self):
        """Calling disconnect twice should not raise."""
        mgr = self._mgr()
        ws = MagicMock()
        org_id = uuid.uuid4()
        user_id = uuid.uuid4()

        # Disconnect without ever connecting — should not raise
        mgr.disconnect(ws, org_id=org_id, user_id=user_id)
