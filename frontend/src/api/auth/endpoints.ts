import { apiFetch } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { AcceptInviteRequest, LoginRequest, UserProfile } from './types'

export function login(payload: LoginRequest): Promise<UserProfile> {
  return apiFetch<UserProfile>(API_ROUTES.auth.login, { method: 'POST', body: payload })
}

export function logout(): Promise<void> {
  return apiFetch<void>(API_ROUTES.auth.logout, { method: 'POST' })
}

export function fetchMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>(API_ROUTES.auth.me, { skipAuthRedirect: true })
}

export function acceptInvite(payload: AcceptInviteRequest): Promise<UserProfile> {
  return apiFetch<UserProfile>(API_ROUTES.invites.accept(payload.token), {
    method: 'POST',
    body: { name: payload.name, password: payload.password },
  })
}
