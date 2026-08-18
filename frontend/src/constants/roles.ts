export const ROLES = {
  ANALYST: 'analyst',
  REVIEWER: 'reviewer',
  CONTROLLER: 'controller',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

export const ROLE_LABELS: Record<Role, string> = {
  [ROLES.ANALYST]: 'Analyst',
  [ROLES.REVIEWER]: 'Reviewer',
  [ROLES.CONTROLLER]: 'Controller',
}

/** Mirrors the backend's invite-role validation: a reviewer cannot invite a controller. */
export function getInvitableRoles(currentUserRole: Role): Role[] {
  if (currentUserRole === ROLES.CONTROLLER) {
    return [ROLES.ANALYST, ROLES.REVIEWER, ROLES.CONTROLLER]
  }
  if (currentUserRole === ROLES.REVIEWER) {
    return [ROLES.ANALYST, ROLES.REVIEWER]
  }
  return []
}
