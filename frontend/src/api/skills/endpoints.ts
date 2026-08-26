import { apiFetchGET, apiFetchPOST } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { Skill, SkillCreate, SkillGenerateRequest } from '@/api/agents/types'

export function listSkills(search?: string): Promise<Skill[]> {
  const url = search
    ? `${API_ROUTES.skills.list}?search=${encodeURIComponent(search)}`
    : API_ROUTES.skills.list
  return apiFetchGET<Skill[]>(url)
}

export function createSkill(skill: SkillCreate): Promise<Skill> {
  return apiFetchPOST<Skill>(API_ROUTES.skills.create, { body: skill })
}

export function generateSkillWithAI(payload: SkillGenerateRequest): Promise<Skill> {
  return apiFetchPOST<Skill>(API_ROUTES.skills.generate, { body: payload })
}