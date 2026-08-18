from uuid import UUID

from app.schemas.base import CamelModel

from app.constants import ChatRole, ProviderName


class ChatMessageIn(CamelModel):
    role: ChatRole
    content: str


class ChatRequest(CamelModel):
    messages: list[ChatMessageIn]
    provider: ProviderName
    recon_session_id: UUID | None = None
