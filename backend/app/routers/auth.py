from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import JWTClaim, REFRESH_TOKEN_COOKIE_NAME, TokenType
from app.constants.routes import AUTH_PREFIX
from app.core.cookies import clear_auth_cookies, set_access_cookie, set_auth_cookies
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import InvalidTokenError, create_access_token, decode_token
from app.models import User
from app.schemas.auth import LoginRequest, SignupRequest, UserOut
from app.services.auth_service import (
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    authenticate,
    issue_tokens,
    signup_org,
)

router = APIRouter(prefix=AUTH_PREFIX, tags=["auth"])


@router.post("/signup", response_model=UserOut)
async def signup(payload: SignupRequest, response: Response, db: AsyncSession = Depends(get_db)) -> User:
    try:
        user = await signup_org(
            db, org_name=payload.org_name, name=payload.name, email=payload.email, password=payload.password
        )
    except EmailAlreadyRegisteredError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered") from exc

    access_token, refresh_token = issue_tokens(user)
    set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)
    return user


@router.post("/login", response_model=UserOut)
async def login(payload: LoginRequest, response: Response, db: AsyncSession = Depends(get_db)) -> User:
    try:
        user = await authenticate(db, email=payload.email, password=payload.password)
    except InvalidCredentialsError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password") from exc

    access_token, refresh_token = issue_tokens(user)
    set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)
    return user


@router.post("/refresh")
async def refresh(request: Request, response: Response, db: AsyncSession = Depends(get_db)) -> dict:
    refresh_cookie = request.cookies.get(REFRESH_TOKEN_COOKIE_NAME)
    if refresh_cookie is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "No refresh token")

    try:
        payload = decode_token(refresh_cookie, expected_type=TokenType.REFRESH)
    except InvalidTokenError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired refresh token") from exc

    user = await db.get(User, UUID(payload[JWTClaim.SUBJECT.value]))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")

    access_token = create_access_token(user_id=user.id, org_id=user.org_id, role=user.role)
    set_access_cookie(response, access_token=access_token)
    return {"ok": True}


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)) -> User:
    return user


@router.post("/logout")
async def logout(response: Response) -> dict:
    clear_auth_cookies(response)
    return {"ok": True}
