"""WebSocket connection manager for real-time presence and board updates.

Maintains an in-memory registry of WebSocket connections grouped by org_id.
Also tracks which users are currently active in which recon sessions.

This is an in-process implementation (no Redis) — sufficient for MVP single-
process deployment. Move to Redis pub/sub in v1.1 for multi-process scaling.
"""
from __future__ import annotations

import json
import uuid
from collections import defaultdict
from typing import Any

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        # org_id → set of active WebSocket connections
        self._connections: dict[uuid.UUID, set[WebSocket]] = defaultdict(set)
        # org_id → {user_id → session_id | None}  (which session each user is currently in)
        self._presence: dict[uuid.UUID, dict[uuid.UUID, uuid.UUID | None]] = defaultdict(dict)

    # ------------------------------------------------------------------
    # Connection lifecycle
    # ------------------------------------------------------------------

    async def connect(self, websocket: WebSocket, org_id: uuid.UUID, user_id: uuid.UUID) -> None:
        await websocket.accept()
        self._connections[org_id].add(websocket)
        self._presence[org_id][user_id] = None

    def disconnect(self, websocket: WebSocket, org_id: uuid.UUID, user_id: uuid.UUID) -> None:
        self._connections[org_id].discard(websocket)
        self._presence[org_id].pop(user_id, None)

    # ------------------------------------------------------------------
    # Presence tracking
    # ------------------------------------------------------------------

    def join_session(self, org_id: uuid.UUID, user_id: uuid.UUID, session_id: uuid.UUID) -> None:
        """Record that a user has opened a specific session."""
        self._presence[org_id][user_id] = session_id

    def leave_session(self, org_id: uuid.UUID, user_id: uuid.UUID) -> None:
        """Record that a user has left their current session."""
        if user_id in self._presence[org_id]:
            self._presence[org_id][user_id] = None

    def get_presence_snapshot(self, org_id: uuid.UUID) -> dict[str, list[str]]:
        """Return {session_id_str: [user_id_str, ...]} for all active sessions in the org."""
        snapshot: dict[str, list[str]] = {}
        for user_id, session_id in self._presence.get(org_id, {}).items():
            if session_id is not None:
                key = str(session_id)
                snapshot.setdefault(key, []).append(str(user_id))
        return snapshot

    # ------------------------------------------------------------------
    # Broadcasting
    # ------------------------------------------------------------------

    async def broadcast_to_org(
        self,
        org_id: uuid.UUID,
        event_type: str,
        payload: dict[str, Any],
    ) -> None:
        """Send a JSON frame to every connected client in the org."""
        frame = json.dumps({"type": event_type, "payload": payload})
        dead: list[WebSocket] = []
        for ws in list(self._connections.get(org_id, set())):
            try:
                await ws.send_text(frame)
            except Exception:  # noqa: BLE001
                dead.append(ws)
        for ws in dead:
            self._connections[org_id].discard(ws)


# Module-level singleton — imported by routers that need to broadcast
manager = ConnectionManager()
