export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
  },
  members: {
    all: ['members'] as const,
    list: () => [...queryKeys.members.all, 'list'] as const,
  },
  invites: {
    all: ['invites'] as const,
    validate: (token: string) => [...queryKeys.invites.all, 'validate', token] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    summary: () => [...queryKeys.dashboard.all, 'summary'] as const,
  },
  agents: {
    all: ['agents'] as const,
    list: () => [...queryKeys.agents.all, 'list'] as const,
  },
  skills: {
    all: ['skills'] as const,
    list: (search?: string) => [...queryKeys.skills.all, 'list', search ?? ''] as const,
  },
  reconSessions: {
    all: ['reconSessions'] as const,
    list: () => [...queryKeys.reconSessions.all, 'list'] as const,
    get: (id: string) => [...queryKeys.reconSessions.all, 'get', id] as const,
    events: (id: string) => [...queryKeys.reconSessions.all, 'events', id] as const,
  },
} as const
