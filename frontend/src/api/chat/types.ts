export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: string
}

export type LLMProviderName = 'anthropic' | 'grok'

export interface ChatStreamRequest {
  messages: ChatMessage[]
  provider: LLMProviderName
  reconSessionId?: string
}
