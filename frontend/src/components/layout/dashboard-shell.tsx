import type { CSSProperties, ReactNode } from 'react'
import { AppSidebar } from '@/components/app-sidebar'
import { SiteHeader } from '@/components/site-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

const SIDEBAR_STYLE = {
  '--sidebar-width': '17.5rem',
  '--header-height': '4rem',
} as CSSProperties

export function DashboardShell({
  title,
  actions,
  children,
  breadcrumbs,
}: {
  title: string
  actions?: ReactNode
  children: ReactNode
  breadcrumbs?: { label: string; href?: string }[]
}) {
  return (
    <SidebarProvider style={SIDEBAR_STYLE}>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title={title} actions={actions} breadcrumbs={breadcrumbs} />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-4">
            <div className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">{children}</div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
