from datetime import timedelta

from fastapi import Response

from app.constants import ACCESS_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_NAME
from app.core.config import settings


def set_access_cookie(response: Response, *, access_token: str) -> None:
    response.set_cookie(
        ACCESS_TOKEN_COOKIE_NAME,
        access_token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=int(timedelta(minutes=settings.access_token_expire_minutes).total_seconds()),
        path="/",
    )


def set_refresh_cookie(response: Response, *, refresh_token: str) -> None:
    response.set_cookie(
        REFRESH_TOKEN_COOKIE_NAME,
        refresh_token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=int(timedelta(days=settings.refresh_token_expire_days).total_seconds()),
        path="/",
    )


def set_auth_cookies(response: Response, *, access_token: str, refresh_token: str) -> None:
    set_access_cookie(response, access_token=access_token)
    set_refresh_cookie(response, refresh_token=refresh_token)


def clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(ACCESS_TOKEN_COOKIE_NAME, path="/")
    response.delete_cookie(REFRESH_TOKEN_COOKIE_NAME, path="/")
