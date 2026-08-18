from enum import Enum
from typing import Final


class EmailTemplate(str, Enum):
    INVITE = "invite"


INVITE_EMAIL_SUBJECT: Final[str] = "You've been invited to join CloseRoom"
POSTMARK_MESSAGE_STREAM: Final[str] = "outbound"
POSTMARK_EMAIL_ENDPOINT: Final[str] = "/email"
POSTMARK_BASE_URL: Final[str] = "https://api.postmarkapp.com"
POSTMARK_TOKEN_HEADER: Final[str] = "X-Postmark-Server-Token"
