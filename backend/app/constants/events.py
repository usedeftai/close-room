from enum import Enum


class SessionEventType(str, Enum):
    SESSION_CREATED = "session_created"
    CHAT_MESSAGE_SENT = "chat_message_sent"
    CHAT_MESSAGE_RECEIVED = "chat_message_received"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    FORK_CREATED = "fork_created"
    FORK_CONTEXT = "fork_context"
