import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { inviteMember, listMembers } from '@/api/members/endpoints'
import type { InviteMemberRequest } from '@/api/members/types'

export function useMembersQuery() {
  return useQuery({
    queryKey: queryKeys.members.list(),
    queryFn: listMembers,
  })
}

export function useInviteMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: InviteMemberRequest) => inviteMember(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.members.list() })
    },
  })
}
