import { DashboardShell } from '@/components/layout/dashboard-shell'
import { InviteMemberDialog } from '@/components/members/invite-member-dialog'
import { MembersTable } from '@/components/members/members-table'
import { useMembersQuery } from '@/queries/members'

export function MembersPage() {
  const { data, isLoading, isError } = useMembersQuery()

  return (
    <DashboardShell title="Members" actions={<InviteMemberDialog />}>
      <div className="px-6 lg:px-8">
        {isLoading && <p className="text-muted-foreground">Loading members…</p>}
        {isError && <p className="text-destructive">Failed to load members.</p>}
        {data && <MembersTable members={data} />}
      </div>
    </DashboardShell>
  )
}
