import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AccountDetailDrawer } from './account-detail-drawer'
import type { DashboardAccountRow } from '@/api/accounts/types'
import {
  RECON_STATUS_BADGE_VARIANT,
  RECON_STATUS_LABELS,
  RECON_STATUS_ORDER,
  type ReconStatus,
} from '@/constants/reconStatus'

const ALL_STATUSES = 'all'

type SortKey = 'name' | 'owner' | 'status' | 'updatedAt'
type SortDirection = 'asc' | 'desc'

function compareRows(a: DashboardAccountRow, b: DashboardAccountRow, key: SortKey): number {
  const av = a[key] ?? ''
  const bv = b[key] ?? ''
  return String(av).localeCompare(String(bv))
}

export function AccountsDataTable({ accounts }: { accounts: DashboardAccountRow[] }) {
  const [statusFilter, setStatusFilter] = useState<ReconStatus | typeof ALL_STATUSES>(ALL_STATUSES)
  const [sortKey, setSortKey] = useState<SortKey>('updatedAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [selectedAccount, setSelectedAccount] = useState<DashboardAccountRow | null>(null)

  const rows = useMemo(() => {
    const filtered =
      statusFilter === ALL_STATUSES
        ? accounts
        : accounts.filter((account) => account.status === statusFilter)

    const sorted = [...filtered].sort((a, b) => {
      const cmp = compareRows(a, b, sortKey)
      return sortDirection === 'asc' ? cmp : -cmp
    })

    return sorted
  }, [accounts, statusFilter, sortKey, sortDirection])

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  return (
    <div className="flex flex-col gap-5 px-6 lg:px-8">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-base font-semibold tracking-tight">Accounts</p>
          <p className="text-xs text-muted-foreground">
            {rows.length} account{rows.length !== 1 ? 's' : ''}
            {statusFilter !== ALL_STATUSES ? ` · filtered by ${RECON_STATUS_LABELS[statusFilter]}` : ''}
          </p>
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as ReconStatus | typeof ALL_STATUSES)}
        >
          <SelectTrigger className="w-52 h-11 rounded-xl px-4">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent className="rounded-2xl p-1">
            <SelectItem value={ALL_STATUSES} className="rounded-xl">All statuses</SelectItem>
            {RECON_STATUS_ORDER.map((status) => (
              <SelectItem key={status} value={status} className="rounded-xl">
                {RECON_STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-3xl border bg-card shadow-xs">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort('name')}
              >
                Account {sortKey === 'name' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
              </TableHead>
              <TableHead>Type</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort('owner')}
              >
                Owner {sortKey === 'owner' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort('status')}
              >
                Status {sortKey === 'status' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => toggleSort('updatedAt')}
              >
                Last Updated {sortKey === 'updatedAt' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  No accounts match this filter.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((account) => (
                <TableRow
                  key={account.id}
                  className="cursor-pointer hover:bg-muted/40 transition-colors"
                  onClick={() => setSelectedAccount(account)}
                >
                  <TableCell className="font-medium">{account.name}</TableCell>
                  <TableCell className="text-muted-foreground">{account.accountType}</TableCell>
                  <TableCell>{account.owner ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={RECON_STATUS_BADGE_VARIANT[account.status]}>
                      {RECON_STATUS_LABELS[account.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(account.updatedAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AccountDetailDrawer
        account={selectedAccount}
        open={selectedAccount !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedAccount(null)
        }}
      />
    </div>
  )
}
