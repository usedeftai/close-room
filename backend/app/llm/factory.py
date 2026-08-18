from app.constants import ProviderName
from app.core.config import Settings
from app.llm.anthropic_provider import AnthropicProvider
from app.llm.base import BaseLLMProvider
from app.llm.grok_provider import GrokProvider


def get_provider(name: ProviderName, settings: Settings) -> BaseLLMProvider:
    if name == ProviderName.ANTHROPIC:
        return AnthropicProvider(api_key=settings.anthropic_api_key)
    if name == ProviderName.GROK:
        return GrokProvider(api_key=settings.xai_api_key, base_url=settings.xai_base_url)
    raise ValueError(f"Unknown provider: {name}")
