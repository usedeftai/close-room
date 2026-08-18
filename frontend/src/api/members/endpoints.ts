import { apiFetch } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { InviteMemberRequest, InviteValidation, Member } from './types'

export function listMembers(): Promise<Member[]> {
  return apiFetch<Member[]>(API_ROUTES.members.list)
}

export function inviteMember(payload: InviteMemberRequest): Promise<void> {
  return apiFetch<void>(API_ROUTES.invites.create, { method: 'POST', body: payload })
}

export function validateInvite(token: string): Promise<InviteValidation> {
  return apiFetch<InviteValidation>(API_ROUTES.invites.validate(token), {
    skipAuthRedirect: true,
  })
}
