import logging
from datetime import datetime
from pathlib import Path

import httpx
from jinja2 import Environment, FileSystemLoader

from app.constants import EmailTemplate, INVITE_EMAIL_SUBJECT
from app.constants.email import POSTMARK_BASE_URL, POSTMARK_EMAIL_ENDPOINT, POSTMARK_MESSAGE_STREAM, POSTMARK_TOKEN_HEADER
from app.core.config import Settings

logger = logging.getLogger(__name__)

_TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
_jinja_env = Environment(loader=FileSystemLoader(_TEMPLATES_DIR), autoescape=True)


class EmailSendError(Exception):
    pass


class EmailService:
    def __init__(self, settings: Settings):
        self._settings = settings

    async def send_invite(
        self,
        *,
        to_email: str,
        org_name: str,
        inviter_name: str,
        role_label: str,
        accept_url: str,
        expires_at: datetime,
    ) -> None:
        context = {
            "org_name": org_name,
            "inviter_name": inviter_name,
            "role_label": role_label,
            "accept_url": accept_url,
            "expires_at": expires_at.strftime("%B %d, %Y"),
        }
        html_body = _jinja_env.get_template(f"email/{EmailTemplate.INVITE.value}.html").render(**context)
        text_body = _jinja_env.get_template(f"email/{EmailTemplate.INVITE.value}.txt").render(**context)

        try:
            async with httpx.AsyncClient(base_url=POSTMARK_BASE_URL, timeout=10.0) as client:
                response = await client.post(
                    POSTMARK_EMAIL_ENDPOINT,
                    headers={
                        POSTMARK_TOKEN_HEADER: self._settings.postmark_server_token,
                        "Accept": "application/json",
                    },
                    json={
                        "From": self._settings.postmark_from_email,
                        "To": to_email,
                        "Subject": INVITE_EMAIL_SUBJECT,
                        "HtmlBody": html_body,
                        "TextBody": text_body,
                        "MessageStream": POSTMARK_MESSAGE_STREAM,
                    },
                )
                response.raise_for_status()
        except httpx.HTTPError as exc:
            logger.warning("Failed to send invite email to %s via Postmark: %s", to_email, exc)
            raise EmailSendError(str(exc)) from exc
