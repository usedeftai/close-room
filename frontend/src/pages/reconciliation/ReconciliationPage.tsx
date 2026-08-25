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
        <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full border border-border/80 bg-muted/30 backdrop-blur-xs w-fit">
          <span
            className={`h-2 w-2 rounded-full transition-colors ${isConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse' : 'bg-muted-foreground/60'}`}
          />
          <span className="text-[11px] font-mono font-medium text-foreground/90 uppercase tracking-wider">
            {isConnected ? 'Live Sync' : 'Connecting…'}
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
