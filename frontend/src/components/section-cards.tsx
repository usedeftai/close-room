import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RECON_STATUS_BADGE_VARIANT, RECON_STATUS_LABELS, RECON_STATUS_ORDER } from '@/constants/reconStatus'
import type { DashboardStats } from '@/api/accounts/types'

export function SectionCards({ stats }: { stats: DashboardStats }) {
  const total = RECON_STATUS_ORDER.reduce((sum, s) => sum + (stats[s] ?? 0), 0)

  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-3 @5xl/main:grid-cols-5 dark:*:data-[slot=card]:bg-card">
      {RECON_STATUS_ORDER.map((status) => {
        const count = stats[status] ?? 0
        const pct = total > 0 ? Math.round((count / total) * 100) : 0

        return (
          <Card key={status} className="@container/card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-medium uppercase tracking-wide">
                {RECON_STATUS_LABELS[status]}
              </CardDescription>
              <CardTitle className="text-3xl font-semibold tabular-nums @[250px]/card:text-4xl">
                {count}
              </CardTitle>
            </CardHeader>
            <CardFooter className="flex items-center justify-between pt-0">
              <span className="text-xs text-muted-foreground">{pct}% of total</span>
              <Badge variant={RECON_STATUS_BADGE_VARIANT[status]} className="text-xs">
                {RECON_STATUS_LABELS[status]}
              </Badge>
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
