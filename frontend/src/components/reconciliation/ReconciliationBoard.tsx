import { useMemo, useState } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { RECON_STATUS_LABELS, RECON_STATUS_ORDER, type ReconStatus } from '@/constants/reconStatus'
import type { ReconciliationSession } from '@/api/reconSessions/types'
import type { ReconciliationAgent } from '@/api/agents/types'
import type { PresenceMap } from '@/hooks/usePresenceSocket'
import { ReconciliationBoardRow } from './ReconciliationBoardRow'

const ALL_STATUSES = 'all'

interface ReconciliationBoardProps {
  sessions: ReconciliationSession[]
  agents: ReconciliationAgent[]
  currentUserId: string
  presenceMap: PresenceMap
  /** Map of user_id → display name (populated by parent from member data if available) */
  memberNames?: Record<string, string>
}

export function ReconciliationBoard({
  sessions,
  agents,
  currentUserId,
  presenceMap,
  memberNames = {},
}: ReconciliationBoardProps) {
  const [statusFilter, setStatusFilter] = useState<ReconStatus | typeof ALL_STATUSES>(ALL_STATUSES)

  const agentMap = useMemo(
    () => Object.fromEntries(agents.map((a) => [a.id, a])),
    [agents],
  )

  const filtered = useMemo(
    () =>
      statusFilter === ALL_STATUSES
        ? sessions
        : sessions.filter((s) => s.status === statusFilter),
    [sessions, statusFilter],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {filtered.length} session{filtered.length !== 1 ? 's' : ''}
          {statusFilter !== ALL_STATUSES ? ` · ${RECON_STATUS_LABELS[statusFilter]}` : ''}
        </p>
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as ReconStatus | typeof ALL_STATUSES)}
        >
          <SelectTrigger size="sm" className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
            {RECON_STATUS_ORDER.map((s) => (
              <SelectItem key={s} value={s}>
                {RECON_STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Account</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="h-24 text-center text-sm text-muted-foreground">
                  No sessions match this filter.
                </td>
              </tr>
            ) : (
              filtered.map((session) => (
                <ReconciliationBoardRow
                  key={session.id}
                  session={session}
                  currentUserId={currentUserId}
                  ownerName={session.ownerUserId ? memberNames[session.ownerUserId] : undefined}
                  agentName={session.agentId ? agentMap[session.agentId]?.name : undefined}
                  presenceUserIds={presenceMap[session.id] ?? []}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
