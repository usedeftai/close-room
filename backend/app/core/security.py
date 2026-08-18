from datetime import datetime, timedelta, timezone
from uuid import UUID

import bcrypt
import jwt

from app.constants import JWTClaim, Role, TokenType
from app.core.config import settings

# bcrypt truncates at 72 bytes; documented and enforced explicitly rather than
# letting the library raise on longer passwords.
_BCRYPT_MAX_PASSWORD_BYTES = 72


def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")[:_BCRYPT_MAX_PASSWORD_BYTES]
    return bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    password_bytes = plain_password.encode("utf-8")[:_BCRYPT_MAX_PASSWORD_BYTES]
    return bcrypt.checkpw(password_bytes, password_hash.encode("utf-8"))


def _create_token(*, user_id: UUID, org_id: UUID, role: Role, token_type: TokenType, expires_delta: timedelta) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        JWTClaim.SUBJECT.value: str(user_id),
        JWTClaim.ORG_ID.value: str(org_id),
        JWTClaim.ROLE.value: role.value,
        JWTClaim.TOKEN_TYPE.value: token_type.value,
        "iat": now,
        "exp": now + expires_delta,
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_access_token(*, user_id: UUID, org_id: UUID, role: Role) -> str:
    return _create_token(
        user_id=user_id,
        org_id=org_id,
        role=role,
        token_type=TokenType.ACCESS,
        expires_delta=timedelta(minutes=settings.access_token_expire_minutes),
    )


def create_refresh_token(*, user_id: UUID, org_id: UUID, role: Role) -> str:
    return _create_token(
        user_id=user_id,
        org_id=org_id,
        role=role,
        token_type=TokenType.REFRESH,
        expires_delta=timedelta(days=settings.refresh_token_expire_days),
    )


class InvalidTokenError(Exception):
    pass


def decode_token(token: str, *, expected_type: TokenType) -> dict:
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    except jwt.PyJWTError as exc:
        raise InvalidTokenError(str(exc)) from exc

    if payload.get(JWTClaim.TOKEN_TYPE.value) != expected_type.value:
        raise InvalidTokenError("Unexpected token type")

    return payload
