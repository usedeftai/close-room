export const ROUTES = {
  login: '/login',
  acceptInvite: '/invite/:token',
  dashboard: '/',
  members: '/members',
  reconciliation: '/reconciliation',
  reconciliationSession: '/reconciliation/sessions/:sessionId',
  agents: '/agents',
} as const

export function buildAcceptInvitePath(token: string): string {
  return `/invite/${token}`
}

export function buildReconciliationSessionPath(sessionId: string): string {
  return `/reconciliation/sessions/${sessionId}`
}

export const API_ROUTES = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/auth/me',
    refresh: '/auth/refresh',
  },
  invites: {
    create: '/invites',
    validate: (token: string) => `/invites/${token}`,
    accept: (token: string) => `/invites/${token}/accept`,
  },
  members: {
    list: '/members',
  },
  dashboard: {
    summary: '/dashboard/summary',
  },
  chat: {
    stream: '/chat/stream',
  },
  agents: {
    list: '/agents',
    create: '/agents',
    delete: (id: string) => `/agents/${id}`,
  },
  skills: {
    list: '/skills',
    create: '/skills',
    generate: '/skills/generate',
  },
  reconSessions: {
    list: '/recon-sessions',
    get: (id: string) => `/recon-sessions/${id}`,
    assignAgent: (id: string) => `/recon-sessions/${id}/agent`,
    updateStatus: (id: string) => `/recon-sessions/${id}/status`,
    events: (id: string) => `/recon-sessions/${id}/events`,
    fork: (id: string) => `/recon-sessions/${id}/fork`,
  },
} as const
