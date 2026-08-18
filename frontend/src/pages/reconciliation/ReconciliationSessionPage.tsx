import { useParams } from 'react-router'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { ReconciliationSessionSidebar } from '@/components/reconciliation/ReconciliationSessionSidebar'
import { ReconciliationSessionThreadView } from '@/components/reconciliation/ReconciliationSessionThreadView'
import { useReconciliationSessionQuery, useReconciliationSessionEventsQuery } from '@/queries/reconSessions'
import { useAgentsQuery } from '@/queries/agents'
import { usePresenceSocket } from '@/hooks/usePresenceSocket'
import { useAuth } from '@/hooks/useAuth'
import type { ChatMessage } from '@/api/chat/types'
import type { ReconciliationSessionEvent } from '@/api/reconSessions/types'

function eventsToChatMessages(events: ReconciliationSessionEvent[]): ChatMessage[] {
  return events
    .filter(
      (e) =>
        e.eventType === 'chat_message_sent' || e.eventType === 'chat_message_received',
    )
    .map((e) => ({
      role: e.eventType === 'chat_message_sent' ? ('user' as const) : ('assistant' as const),
      content: (e.payload.content as string) ?? '',
    }))
}

export function ReconciliationSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const { user } = useAuth()
  const { presenceMap } = usePresenceSocket()

  const { data: session, isLoading: sessionLoading } = useReconciliationSessionQuery(sessionId ?? '')
  const { data: events, isLoading: eventsLoading } = useReconciliationSessionEventsQuery(sessionId ?? '')
  const { data: agents } = useAgentsQuery()

  const isLoading = sessionLoading || eventsLoading

  const forkContextEvent = events?.find((e) => e.eventType === 'fork_context')
  const chatHistory = events ? eventsToChatMessages(events) : []

  const assignedAgent = session?.agentId ? agents?.find((a) => a.id === session.agentId) : undefined

  // Compute which other users are present in this session
  const presentUserIds = sessionId ? (presenceMap[sessionId] ?? []) : []
  const observingOthers = presentUserIds.filter((uid) => uid !== user?.id)

  return (
    <DashboardShell
      title="Reconciliation Session"
      breadcrumbs={[
        { label: 'Reconciliation', href: '/reconciliation' },
        { label: session?.glAccountId ?? 'Session' },
      ]}
    >
      {isLoading && (
        <div className="px-4 lg:px-6">
          <p className="text-muted-foreground">Loading session…</p>
        </div>
      )}

      {session && (
        <div className="flex flex-1 gap-6 px-4 lg:px-6">
          {/* Sidebar */}
          <ReconciliationSessionSidebar
            session={session}
            agent={assignedAgent}
            currentUserRole={user?.role}
          />

          {/* Thread */}
          <div className="flex flex-1 flex-col gap-3 overflow-hidden">
            {/* Reviewer presence banner */}
            {observingOthers.length > 0 && (
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs text-yellow-800 dark:border-yellow-900 dark:bg-yellow-950 dark:text-yellow-200">
                {observingOthers.length === 1
                  ? 'A teammate is observing this session.'
                  : `${observingOthers.length} teammates are observing this session.`}
              </div>
            )}

            <ReconciliationSessionThreadView
              session={session}
              chatHistory={chatHistory}
              forkContextEvent={forkContextEvent}
              provider={assignedAgent?.provider ?? 'anthropic'}
            />
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
