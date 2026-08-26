"use client"

import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RECON_STATUS_BADGE_VARIANT, RECON_STATUS_LABELS, RECON_STATUS_ORDER } from '@/constants/reconStatus'
import type { DashboardStats } from '@/api/accounts/types'

export function SectionCards({ stats }: { stats?: DashboardStats }) {
  const safeStats = stats ?? ({} as DashboardStats)
  const total = RECON_STATUS_ORDER.reduce((sum, s) => sum + (safeStats[s] ?? 0), 0)

  return (
    <div className="grid grid-cols-1 gap-4 px-6 lg:px-8 @xl/main:grid-cols-3 @5xl/main:grid-cols-5">
      {RECON_STATUS_ORDER.map((status) => {
        const count = safeStats[status] ?? 0
        const pct = total > 0 ? Math.round((count / total) * 100) : 0

        return (
          <Card key={status} className="@container/card transition-all duration-200 hover:-translate-y-0.5">
            <CardHeader className="pb-2 gap-1">
              <CardDescription className="text-[11px] font-mono font-medium uppercase tracking-wider text-muted-foreground">
                {RECON_STATUS_LABELS[status]}
              </CardDescription>
              <CardTitle className="text-3xl font-semibold tracking-tight tabular-nums @[250px]/card:text-4xl text-foreground">
                {count}
              </CardTitle>
            </CardHeader>
            <CardFooter className="flex items-center justify-between pt-2 border-t border-border/40">
              <span className="text-xs font-mono font-medium text-muted-foreground tabular-nums">{pct}%</span>
              <Badge variant={RECON_STATUS_BADGE_VARIANT[status]} className="text-[11px]">
                {RECON_STATUS_LABELS[status]}
              </Badge>
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
