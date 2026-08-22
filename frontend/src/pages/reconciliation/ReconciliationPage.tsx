import { DashboardShell } from '@/components/layout/dashboard-shell'
import { ReconciliationBoard } from '@/components/reconciliation/ReconciliationBoard'
import { useReconciliationSessionsQuery } from '@/queries/reconSessions'
import { useAgentsQuery } from '@/queries/agents'
import { usePresenceSocket } from '@/hooks/usePresenceSocket'
import { useAuth } from '@/hooks/useAuth'

export function ReconciliationPage() {
  const { user } = useAuth()
  const { data: sessions, isLoading, isError } = useReconciliationSessionsQuery()
  const { data: agents } = useAgentsQuery()
  const { presenceMap, isConnected } = usePresenceSocket()

  return (
    <DashboardShell title="Reconciliation">
      <div className="flex flex-col gap-6 px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-muted-foreground'}`}
          />
          <span className="text-xs font-medium text-muted-foreground">
            {isConnected ? 'Live' : 'Connecting…'}
          </span>
        </div>

        {isLoading && <p className="text-muted-foreground">Loading sessions…</p>}
        {isError && <p className="text-destructive">Failed to load reconciliation sessions.</p>}
        {sessions && user && (
          <ReconciliationBoard
            sessions={sessions}
            agents={agents ?? []}
            currentUserId={user.id}
            presenceMap={presenceMap}
          />
        )}
      </div>
    </DashboardShell>
  )
}
