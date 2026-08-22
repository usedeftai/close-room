"use client"

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { RECON_STATUS_LABELS, RECON_STATUS_ORDER } from "@/constants/reconStatus"
import type { DashboardStats } from "@/api/accounts/types"

const chartConfig = {
  count: {
    label: "Accounts",
    color: "var(--primary)",
  },
} satisfies ChartConfig

export function ChartAreaInteractive({ stats }: { stats?: DashboardStats }) {
  const safeStats = stats ?? ({} as DashboardStats)
  const chartData = RECON_STATUS_ORDER.map((status) => ({
    status: RECON_STATUS_LABELS[status],
    count: safeStats[status] ?? 0,
  }))

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Close Cycle Status Breakdown</CardTitle>
        <CardDescription>Accounts by reconciliation status, current close cycle</CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
          <BarChart data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="status" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
