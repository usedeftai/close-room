from enum import Enum
from typing import Final


class JWTClaim(str, Enum):
    SUBJECT = "sub"
    ORG_ID = "org_id"
    ROLE = "role"
    TOKEN_TYPE = "type"


class TokenType(str, Enum):
    ACCESS = "access"
    REFRESH = "refresh"


ACCESS_TOKEN_COOKIE_NAME: Final[str] = "closeroom_access_token"
REFRESH_TOKEN_COOKIE_NAME: Final[str] = "closeroom_refresh_token"
