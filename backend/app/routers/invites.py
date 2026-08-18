from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import Role
from app.constants.routes import INVITES_PREFIX
from app.core.config import settings
from app.core.cookies import set_auth_cookies
from app.core.database import get_db
from app.core.deps import require_role
from app.models import Organization, User
from app.schemas.invite import InviteAcceptRequest, InviteCreateRequest, InviteOut, InvitePublicOut
from app.services.email_service import EmailService
from app.services.invite_service import (
    InviteAlreadyPendingError,
    InviteExpiredError,
    InviteNotFoundError,
    InviteNotPendingError,
    RoleNotInvitableError,
    accept_invite as accept_invite_service,
    create_invite,
    get_invite_by_token,
)
from app.services.auth_service import issue_tokens

router = APIRouter(prefix=INVITES_PREFIX, tags=["invites"])


def get_email_service() -> EmailService:
    return EmailService(settings)


@router.post("", response_model=InviteOut, status_code=status.HTTP_201_CREATED)
async def create_invite_endpoint(
    payload: InviteCreateRequest,
    inviter: User = Depends(require_role(Role.CONTROLLER, Role.REVIEWER)),
    db: AsyncSession = Depends(get_db),
    email_service: EmailService = Depends(get_email_service),
):
    try:
        invite = await create_invite(
            db, inviter=inviter, email=payload.email, role=payload.role, email_service=email_service
        )
    except RoleNotInvitableError as exc:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You cannot invite that role") from exc
    except InviteAlreadyPendingError as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, "An invite is already pending for this email") from exc

    return invite


@router.get("/{token}", response_model=InvitePublicOut)
async def get_invite(token: str, db: AsyncSession = Depends(get_db)):
    try:
        invite = await get_invite_by_token(db, token)
    except InviteNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invite not found") from exc

    org = await db.get(Organization, invite.org_id)
    return InvitePublicOut(
        email=invite.email, org_name=org.name if org else "", role=invite.role, status=invite.status
    )


@router.post("/{token}/accept", response_model=None)
async def accept_invite_endpoint(
    token: str, payload: InviteAcceptRequest, response: Response, db: AsyncSession = Depends(get_db)
):
    try:
        user = await accept_invite_service(db, token=token, name=payload.name, password=payload.password)
    except InviteNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invite not found") from exc
    except InviteNotPendingError as exc:
        raise HTTPException(status.HTTP_410_GONE, "Invite already used") from exc
    except InviteExpiredError as exc:
        raise HTTPException(status.HTTP_410_GONE, "Invite expired") from exc

    access_token, refresh_token = issue_tokens(user)
    set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)
    return {"id": str(user.id), "email": user.email}
