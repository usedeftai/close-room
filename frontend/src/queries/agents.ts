import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { createAgent, deleteAgent, listAgents } from '@/api/agents/endpoints'
import type { ReconciliationAgentCreate } from '@/api/agents/types'

export function useAgentsQuery() {
  return useQuery({
    queryKey: queryKeys.agents.list(),
    queryFn: listAgents,
  })
}

export function useCreateAgentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ReconciliationAgentCreate) => createAgent(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.agents.list() })
    },
  })
}

export function useDeleteAgentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAgent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.agents.list() })
    },
  })
}
