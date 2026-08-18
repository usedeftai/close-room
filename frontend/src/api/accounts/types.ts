import type { ReconStatus } from '@/constants/reconStatus'

export interface DashboardAccountRow {
  id: string
  name: string
  accountType: string
  owner: string | null
  status: ReconStatus
  updatedAt: string
}

export type DashboardStats = Record<ReconStatus, number>

export interface DashboardSummary {
  stats: DashboardStats
  accounts: DashboardAccountRow[]
}
