import type { Role } from '@/constants/roles'

export interface UserProfile {
  id: string
  orgId: string
  name: string
  email: string
  role: Role
}

export interface LoginRequest {
  email: string
  password: string
}

export interface AcceptInviteRequest {
  token: string
  name: string
  password: string
}
