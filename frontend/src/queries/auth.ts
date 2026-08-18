import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { acceptInvite, fetchMe, login, logout } from '@/api/auth/endpoints'
import { validateInvite } from '@/api/members/endpoints'
import type { AcceptInviteRequest, LoginRequest } from '@/api/auth/types'

export function useMeQuery() {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: fetchMe,
    retry: false,
  })
}

export function useLoginMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: LoginRequest) => login(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me(), user)
    },
  })
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.auth.me(), null)
      queryClient.clear()
    },
  })
}

export function useAcceptInviteMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AcceptInviteRequest) => acceptInvite(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me(), user)
    },
  })
}

export function useValidateInviteQuery(token: string) {
  return useQuery({
    queryKey: queryKeys.invites.validate(token),
    queryFn: () => validateInvite(token),
    retry: false,
    enabled: token.length > 0,
  })
}
