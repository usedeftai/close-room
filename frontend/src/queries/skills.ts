import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { createSkill, generateSkillWithAI, listSkills } from '@/api/skills/endpoints'
import type { SkillCreate, SkillGenerateRequest } from '@/api/agents/types'

export function useSkillsQuery(search?: string) {
  return useQuery({
    queryKey: queryKeys.skills.list(search),
    queryFn: () => listSkills(search),
  })
}

export function useCreateSkillMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (skill: SkillCreate) => createSkill(skill),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.skills.all })
    },
  })
}

export function useGenerateSkillMutation() {
  return useMutation({
    mutationFn: (req: SkillGenerateRequest) => generateSkillWithAI(req),
  })
}




