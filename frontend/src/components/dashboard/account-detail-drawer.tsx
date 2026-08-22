import { useNavigate } from 'react-router'
import { BuildingOfficeIcon } from '@phosphor-icons/react'
import { XIcon } from 'lucide-react'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { RECON_STATUS, RECON_STATUS_BADGE_VARIANT, RECON_STATUS_LABELS } from '@/constants/reconStatus'
import { ROUTES } from '@/constants/routes'
import type { DashboardAccountRow } from '@/api/accounts/types'

interface AccountDetailDrawerProps {
  account: DashboardAccountRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AccountDetailDrawer({
  account,
  open,
  onOpenChange,
}: AccountDetailDrawerProps) {
  const navigate = useNavigate()

  if (!account) return null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex w-full flex-col sm:max-w-md h-full rounded-none sm:rounded-l-3xl border-l border-border bg-card shadow-2xl p-0"
      >
        <SheetHeader className="border-b border-border/60 pb-4 px-6 pt-6 text-left flex flex-row items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-2xs">
              <BuildingOfficeIcon className="size-5" />
            </div>
            <div>
              <SheetTitle className="text-lg font-bold tracking-tight">
                {account.name}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                GL ID: {account.id} · {account.accountType}
              </SheetDescription>
            </div>
          </div>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              />
            }
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetClose>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-4">
          <div className="flex flex-col gap-5">
            {/* Status Section */}
            <div className="flex flex-col gap-2 rounded-2xl bg-muted/30 p-4 border border-border/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Reconciliation Status
                </span>
                <Badge variant={RECON_STATUS_BADGE_VARIANT[account.status]}>
                  {RECON_STATUS_LABELS[account.status]}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                {account.status === RECON_STATUS.CERTIFIED
                  ? 'All general ledger transactions have been certified and reconciled with external records.'
                  : account.status === RECON_STATUS.FLAGGED
                    ? 'Discrepancies or threshold variances have been flagged for controller review.'
                    : account.status === RECON_STATUS.READY_FOR_REVIEW
                      ? 'Automated reconciliations complete; awaiting final controller sign-off.'
                      : account.status === RECON_STATUS.IN_PROGRESS
                        ? 'Reconciliation session is currently active with automated variance checks.'
                        : 'Pending reconciliation for the current financial close cycle.'}
              </p>
            </div>

            {/* Account Details Metadata */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl border border-border/60 p-3.5 bg-card shadow-2xs">
                <span className="text-xs text-muted-foreground font-medium">Owner</span>
                <p className="font-semibold text-foreground mt-0.5">{account.owner ?? 'Unassigned'}</p>
              </div>
              <div className="rounded-2xl border border-border/60 p-3.5 bg-card shadow-2xs">
                <span className="text-xs text-muted-foreground font-medium">Account Type</span>
                <p className="font-semibold text-foreground mt-0.5">{account.accountType}</p>
              </div>
            </div>

            {/* Timeline */}
            <div className="flex flex-col gap-1.5 text-xs text-muted-foreground border-t border-border/60 pt-3">
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span className="font-medium text-foreground">
                  {new Date(account.updatedAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </ScrollArea>

        <SheetFooter className="border-t border-border/60 px-6 py-4 flex flex-row gap-3 justify-end mt-auto">
          <SheetClose render={<Button variant="outline" className="flex-1 sm:flex-initial" />}>
            Close
          </SheetClose>
          <Button
            className="flex-1 sm:flex-initial"
            onClick={() => {
              onOpenChange(false)
              navigate(ROUTES.reconciliation)
            }}
          >
            Open Reconciliation
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
