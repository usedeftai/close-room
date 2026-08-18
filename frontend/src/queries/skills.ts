import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/constants/queryKeys'
import { listSkills } from '@/api/skills/endpoints'

export function useSkillsQuery(search?: string) {
  return useQuery({
    queryKey: queryKeys.skills.list(search),
    queryFn: () => listSkills(search),
  })
}
