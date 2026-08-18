from abc import ABC, abstractmethod
from collections.abc import AsyncIterator

from app.constants import ChatRole


class ChatMessage:
    def __init__(self, role: ChatRole, content: str):
        self.role = role
        self.content = content


class BaseLLMProvider(ABC):
    @abstractmethod
    def stream_chat(
        self,
        messages: list[ChatMessage],
        *,
        system_prompt: str | None = None,
    ) -> AsyncIterator[str]:
        """Yield incremental text chunks (deltas) as the model generates them."""
        raise NotImplementedError
