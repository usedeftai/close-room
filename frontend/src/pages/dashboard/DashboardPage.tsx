import { AccountsDataTable } from '@/components/dashboard/accounts-data-table'
import { ChatPanel } from '@/components/chat/chat-panel'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { ChartAreaInteractive } from '@/components/chart-area-interactive'
import { SectionCards } from '@/components/section-cards'
import { useDashboardSummaryQuery } from '@/queries/dashboard'

export function DashboardPage() {
  const { data, isLoading, isError } = useDashboardSummaryQuery()

  return (
    <DashboardShell title="Dashboard" actions={<ChatPanel />}>
      {isLoading && <p className="px-4 text-muted-foreground lg:px-6">Loading dashboard…</p>}
      {isError && (
        <p className="px-4 text-destructive lg:px-6">Failed to load dashboard data.</p>
      )}
      {data && (
        <>
          <SectionCards stats={data.stats} />
          <div className="px-4 lg:px-6">
            <ChartAreaInteractive stats={data.stats} />
          </div>
          <AccountsDataTable accounts={data.accounts} />
        </>
      )}
    </DashboardShell>
  )
}
