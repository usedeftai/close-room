export const SSE_EVENTS = {
  TOKEN: 'token',
  DONE: 'done',
  ERROR: 'error',
} as const

export type SSEEventName = (typeof SSE_EVENTS)[keyof typeof SSE_EVENTS]
