from enum import Enum
from typing import Final


class ProviderName(str, Enum):
    ANTHROPIC = "anthropic"
    GROK = "grok"


class SSEEvent(str, Enum):
    TOKEN = "token"
    DONE = "done"
    ERROR = "error"


class ChatRole(str, Enum):
    SYSTEM = "system"
    USER = "user"
    ASSISTANT = "assistant"


# Confirmed current in this environment (Claude 5 family model roster).
ANTHROPIC_MODEL: Final[str] = "claude-sonnet-5"

# NOT VERIFIED — placeholder only. A human must confirm the current xAI Grok
# model id against xAI's live docs/dashboard before relying on this in production.
XAI_MODEL: Final[str] = "grok-4"

ANTHROPIC_MAX_TOKENS: Final[int] = 1024

RECON_ASSIST_SYSTEM_PROMPT: Final[str] = (
    "You are a reconciliation assistant helping a finance team close their books. "
    "Help the analyst investigate variances, propose adjusting entries, and explain "
    "your reasoning clearly. Never claim an entry has been posted to the GL — you can "
    "only propose actions for a human to review and approve."
)
