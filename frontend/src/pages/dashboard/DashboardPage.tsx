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
      {isLoading && <p className="px-6 text-muted-foreground lg:px-8">Loading dashboard…</p>}
      {isError && (
        <p className="px-6 text-destructive lg:px-8">Failed to load dashboard data.</p>
      )}
      {data && (
        <>
          <SectionCards stats={data.stats} />
          <div className="px-6 lg:px-8">
            <ChartAreaInteractive stats={data.stats} />
          </div>
          <AccountsDataTable accounts={data.accounts} />
        </>
      )}
    </DashboardShell>
  )
}
