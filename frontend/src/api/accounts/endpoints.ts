import { apiFetch } from '@/api/client'
import { API_ROUTES } from '@/constants/routes'
import type { DashboardSummary } from './types'

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>(API_ROUTES.dashboard.summary)
}
