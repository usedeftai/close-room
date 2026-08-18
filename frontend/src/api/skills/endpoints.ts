import { apiFetch } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { Skill } from '@/api/agents/types'

export function listSkills(search?: string): Promise<Skill[]> {
  const url = search
    ? `${API_ROUTES.skills.list}?search=${encodeURIComponent(search)}`
    : API_ROUTES.skills.list
  return apiFetch<Skill[]>(url)
}
