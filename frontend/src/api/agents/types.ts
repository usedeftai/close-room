export type ProviderName = 'anthropic' | 'grok'

export interface ReconciliationAgentSkill {
  id: string
  agentId: string
  skillKey: string
  skillLabel: string
  skillDescription: string
  promptInjection: string
  createdAt: string
}

export interface ReconciliationAgent {
  id: string
  orgId: string
  createdByUserId: string
  name: string
  provider: ProviderName
  systemPrompt: string
  skills: ReconciliationAgentSkill[]
  createdAt: string
}

export interface ReconciliationAgentSkillCreate {
  skillKey: string
  skillLabel: string
  skillDescription?: string
  promptInjection?: string
}

export interface ReconciliationAgentCreate {
  name: string
  provider: ProviderName
  systemPrompt: string
  skills: ReconciliationAgentSkillCreate[]
}

export interface Skill {
  skillKey: string
  skillLabel: string
  skillDescription: string
  promptInjection: string
  source: 'built_in' | 'remote'
}

export interface SkillCreate {
  skillKey: string
  skillLabel: string
  skillDescription?: string
  promptInjection?: string
  source?: 'built_in' | 'remote'
}

export interface SkillGenerateRequest {
  prompt: string
  provider?: ProviderName
}

