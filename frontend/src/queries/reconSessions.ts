import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import {
  assignAgent,
  forkReconciliationSession,
  getReconciliationSession,
  getReconciliationSessionEvents,
  listReconciliationSessions,
  patchReconciliationSessionStatus,
} from '@/api/reconSessions/endpoints'
import type { ReconStatus } from '@/constants/reconStatus'

export function useReconciliationSessionsQuery() {
  return useQuery({
    queryKey: queryKeys.reconSessions.list(),
    queryFn: listReconciliationSessions,
  })
}

export function useReconciliationSessionQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.reconSessions.get(id),
    queryFn: () => getReconciliationSession(id),
    enabled: !!id,
  })
}

export function useReconciliationSessionEventsQuery(sessionId: string) {
  return useQuery({
    queryKey: queryKeys.reconSessions.events(sessionId),
    queryFn: () => getReconciliationSessionEvents(sessionId),
    enabled: !!sessionId,
  })
}

export function useAssignAgentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sessionId, agentId }: { sessionId: string; agentId: string }) =>
      assignAgent(sessionId, agentId),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.list() })
      queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.get(updated.id) })
    },
  })
}

export function usePatchSessionStatusMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sessionId, status }: { sessionId: string; status: ReconStatus }) =>
      patchReconciliationSessionStatus(sessionId, status),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.list() })
      queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.get(updated.id) })
    },
  })
}

export function useForkSessionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sessionId: string) => forkReconciliationSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.list() })
    },
  })
}
