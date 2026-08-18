import { apiFetch } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { ReconciliationAgent, ReconciliationAgentCreate } from './types'

export function listAgents(): Promise<ReconciliationAgent[]> {
  return apiFetch<ReconciliationAgent[]>(API_ROUTES.agents.list)
}

export function createAgent(payload: ReconciliationAgentCreate): Promise<ReconciliationAgent> {
  return apiFetch<ReconciliationAgent>(API_ROUTES.agents.create, {
    method: 'POST',
    body: payload,
  })
}

export function deleteAgent(id: string): Promise<void> {
  return apiFetch<void>(API_ROUTES.agents.delete(id), { method: 'DELETE' })
}
