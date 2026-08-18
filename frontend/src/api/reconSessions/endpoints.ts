import { apiFetch } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { ReconciliationSession, ReconciliationSessionEvent } from './types'
import type { ReconStatus } from '@/constants/reconStatus'

export function listReconciliationSessions(): Promise<ReconciliationSession[]> {
  return apiFetch<ReconciliationSession[]>(API_ROUTES.reconSessions.list)
}

export function getReconciliationSession(id: string): Promise<ReconciliationSession> {
  return apiFetch<ReconciliationSession>(API_ROUTES.reconSessions.get(id))
}

export function assignAgent(sessionId: string, agentId: string): Promise<ReconciliationSession> {
  return apiFetch<ReconciliationSession>(API_ROUTES.reconSessions.assignAgent(sessionId), {
    method: 'PATCH',
    body: { agentId },
  })
}

export function patchReconciliationSessionStatus(
  sessionId: string,
  status: ReconStatus,
): Promise<ReconciliationSession> {
  return apiFetch<ReconciliationSession>(API_ROUTES.reconSessions.updateStatus(sessionId), {
    method: 'PATCH',
    body: { status },
  })
}

export function getReconciliationSessionEvents(sessionId: string): Promise<ReconciliationSessionEvent[]> {
  return apiFetch<ReconciliationSessionEvent[]>(API_ROUTES.reconSessions.events(sessionId))
}

export function forkReconciliationSession(sessionId: string): Promise<ReconciliationSession> {
  return apiFetch<ReconciliationSession>(API_ROUTES.reconSessions.fork(sessionId), {
    method: 'POST',
  })
}
