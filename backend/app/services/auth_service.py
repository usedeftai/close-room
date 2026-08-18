from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.constants import Role
from app.core.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.models import Organization, User


class InvalidCredentialsError(Exception):
    pass


class EmailAlreadyRegisteredError(Exception):
    pass


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def signup_org(db: AsyncSession, *, org_name: str, name: str, email: str, password: str) -> User:
    existing = await get_user_by_email(db, email)
    if existing is not None:
        raise EmailAlreadyRegisteredError()

    async with db.begin():
        org = Organization(name=org_name)
        db.add(org)
        await db.flush()

        user = User(
            org_id=org.id,
            name=name,
            email=email,
            password_hash=hash_password(password),
            role=Role.CONTROLLER,
        )
        db.add(user)
        await db.flush()

    await db.refresh(user)
    return user


async def authenticate(db: AsyncSession, *, email: str, password: str) -> User:
    user = await get_user_by_email(db, email)
    if user is None or not verify_password(password, user.password_hash):
        raise InvalidCredentialsError()
    return user


def issue_tokens(user: User) -> tuple[str, str]:
    access_token = create_access_token(user_id=user.id, org_id=user.org_id, role=user.role)
    refresh_token = create_refresh_token(user_id=user.id, org_id=user.org_id, role=user.role)
    return access_token, refresh_token
