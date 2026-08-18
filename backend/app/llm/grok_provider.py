from collections.abc import AsyncIterator

import openai

from app.constants.llm import XAI_MODEL
from app.llm.base import BaseLLMProvider, ChatMessage


class GrokProvider(BaseLLMProvider):
    """Wraps xAI's OpenAI-compatible chat completions API."""

    def __init__(self, api_key: str, base_url: str, model: str = XAI_MODEL):
        self._client = openai.AsyncOpenAI(api_key=api_key, base_url=base_url)
        self._model = model

    async def stream_chat(
        self,
        messages: list[ChatMessage],
        *,
        system_prompt: str | None = None,
    ) -> AsyncIterator[str]:
        openai_messages = []
        if system_prompt:
            openai_messages.append({"role": "system", "content": system_prompt})
        openai_messages += [{"role": m.role.value, "content": m.content} for m in messages]

        stream = await self._client.chat.completions.create(
            model=self._model,
            messages=openai_messages,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta.content
            if delta:
                yield delta
