import { Fragment, type ReactNode } from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { ModeToggle } from '@/components/mode-toggle'
import { CommandMenu } from '@/components/layout/command-menu'
import { NotificationsMenu } from '@/components/layout/notifications-menu'

export function SiteHeader({
  title = 'Documents',
  actions,
  breadcrumbs,
}: {
  title?: string
  actions?: ReactNode
  breadcrumbs?: { label: string; href?: string }[]
}) {
  const crumbs = breadcrumbs ?? [{ label: title }]

  return (
    <header className="sticky top-0 z-30 flex h-(--header-height) shrink-0 items-center border-b border-border/60 bg-background/80 backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center justify-between gap-3 px-6 lg:px-8">
        {/* Left Side: Sidebar toggle + Breadcrumbs */}
        <div className="flex items-center gap-2 lg:gap-3">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mx-1 h-4 data-vertical:self-auto" />
          <Breadcrumb>
            <BreadcrumbList>
              {crumbs.map((crumb, i) => (
                <Fragment key={crumb.label || i}>
                  <BreadcrumbItem>
                    {crumb.href ? (
                      <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage className="font-semibold text-foreground">
                        {crumb.label}
                      </BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                  {i < crumbs.length - 1 && <BreadcrumbSeparator />}
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Right Side: Global Command Menu + Actions + Notifications + Theme */}
        <div className="flex items-center gap-2 sm:gap-3">
          <CommandMenu />
          {actions}
          <NotificationsMenu />
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
