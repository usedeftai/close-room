import type { Role } from '@/constants/roles'

export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'revoked'

export interface Member {
  id: string
  name: string
  email: string
  role: Role
  isPending: boolean
  inviteStatus: InviteStatus | null
  createdAt: string
}

export interface InviteMemberRequest {
  email: string
  role: Role
}

export interface InviteValidation {
  email: string
  orgName: string
  role: Role
  status: 'pending' | 'expired' | 'accepted'
}
