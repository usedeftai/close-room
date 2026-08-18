"""WebSocket router — /ws/presence endpoint."""
import json
from uuid import UUID

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.constants import ACCESS_TOKEN_COOKIE_NAME, JWTClaim, TokenType
from app.core.security import InvalidTokenError, decode_token
from app.ws.manager import manager

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/presence")
async def presence_endpoint(websocket: WebSocket) -> None:
    """Real-time presence and session-update broadcast channel.

    Authentication: reads the access_token HTTP-only cookie from the upgrade
    request headers. Closes the connection with code 1008 (policy violation)
    if the token is missing or invalid.

    Client messages (JSON):
        {"type": "join_session",  "session_id": "<uuid>"}
        {"type": "leave_session"}
        {"type": "heartbeat"}

    Server frames (JSON):
        {"type": "presence_snapshot", "payload": {session_id: [user_id, ...]}}
        {"type": "session_updated",   "payload": {...}}
        {"type": "presence_updated",  "payload": {session_id: [user_id, ...]}}
    """
    # --- Authenticate on upgrade ---
    token = websocket.cookies.get(ACCESS_TOKEN_COOKIE_NAME)
    if token is None:
        await websocket.close(code=1008)
        return

    try:
        claims = decode_token(token, expected_type=TokenType.ACCESS)
    except InvalidTokenError:
        await websocket.close(code=1008)
        return

    user_id = UUID(claims[JWTClaim.SUBJECT.value])
    org_id = UUID(claims[JWTClaim.ORG_ID.value])

    await manager.connect(websocket, org_id=org_id, user_id=user_id)

    # Send initial presence snapshot
    snapshot = manager.get_presence_snapshot(org_id)
    await websocket.send_text(
        json.dumps({"type": "presence_snapshot", "payload": snapshot})
    )

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            msg_type = msg.get("type")

            if msg_type == "join_session":
                session_id_str = msg.get("session_id")
                if session_id_str:
                    try:
                        session_id = UUID(session_id_str)
                    except ValueError:
                        continue
                    manager.join_session(org_id, user_id, session_id)
                    # Broadcast updated presence to whole org
                    await manager.broadcast_to_org(
                        org_id,
                        "presence_updated",
                        manager.get_presence_snapshot(org_id),
                    )

            elif msg_type == "leave_session":
                manager.leave_session(org_id, user_id)
                await manager.broadcast_to_org(
                    org_id,
                    "presence_updated",
                    manager.get_presence_snapshot(org_id),
                )

            elif msg_type == "heartbeat":
                # Heartbeat acknowledged — no broadcast needed
                pass

    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(websocket, org_id=org_id, user_id=user_id)
        # Broadcast departure so live board presence dots update
        await manager.broadcast_to_org(
            org_id,
            "presence_updated",
            manager.get_presence_snapshot(org_id),
        )
