from enum import Enum


class Role(str, Enum):
    ANALYST = "analyst"
    REVIEWER = "reviewer"
    CONTROLLER = "controller"
    AUDITOR_READONLY = "auditor_readonly"


INVITER_ROLES: tuple[Role, ...] = (Role.CONTROLLER, Role.REVIEWER)

INVITABLE_ROLES_BY_INVITER: dict[Role, tuple[Role, ...]] = {
    Role.CONTROLLER: (Role.ANALYST, Role.REVIEWER, Role.CONTROLLER),
    Role.REVIEWER: (Role.ANALYST, Role.REVIEWER),
}
