import type { ReconStatus } from '@/constants/reconStatus'

export interface ReconciliationSession {
  id: string
  closeCycleId: string
  glAccountId: string
  ownerUserId: string | null
  agentId: string | null
  status: ReconStatus
  createdAt: string
  updatedAt: string
}

export type SessionEventActorType = 'user' | 'agent' | 'system'
export type SessionEventType =
  | 'session_created'
  | 'chat_message_sent'
  | 'chat_message_received'
  | 'status_changed'
  | 'note_added'
  | 'fork_created'
  | 'fork_context'

export interface ReconciliationSessionEvent {
  id: string
  reconSessionId: string
  actorType: SessionEventActorType
  actorId: string | null
  eventType: SessionEventType
  payload: Record<string, unknown>
  createdAt: string
}
