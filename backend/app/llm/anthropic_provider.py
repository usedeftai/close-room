from collections.abc import AsyncIterator

import anthropic

from app.constants.llm import ANTHROPIC_MAX_TOKENS, ANTHROPIC_MODEL
from app.llm.base import BaseLLMProvider, ChatMessage


class AnthropicProvider(BaseLLMProvider):
    def __init__(self, api_key: str, model: str = ANTHROPIC_MODEL):
        self._client = anthropic.AsyncAnthropic(api_key=api_key)
        self._model = model

    async def stream_chat(
        self,
        messages: list[ChatMessage],
        *,
        system_prompt: str | None = None,
    ) -> AsyncIterator[str]:
        anthropic_messages = [{"role": m.role.value, "content": m.content} for m in messages]
        async with self._client.messages.stream(
            model=self._model,
            max_tokens=ANTHROPIC_MAX_TOKENS,
            system=system_prompt or "",
            messages=anthropic_messages,
        ) as stream:
            async for text in stream.text_stream:
                yield text
