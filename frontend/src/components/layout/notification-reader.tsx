'use client'

import { useCallback } from 'react'
import {
  ClockIcon,
  ExternalLinkIcon,
  Trash2Icon,
  BotIcon,
  UsersIcon,
  AlertTriangleIcon,
  SparklesIcon,
  CheckCircle2Icon,
  MailIcon,
  MailOpenIcon,
  ArrowRightIcon,
  InfoIcon,
  ScaleIcon,
} from 'lucide-react'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

export type NotificationType = 'recon' | 'agent' | 'warning' | 'member' | 'system'
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface NotificationItem {
  id: string
  title: string
  description: string
  details?: string
  timestamp: string
  exactTime?: string
  unread: boolean
  type: NotificationType
  priority?: NotificationPriority
  link?: string
  actionLabel?: string
  metadata?: Record<string, string | number>
}

interface NotificationReaderProps {
  notification: NotificationItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onToggleRead?: (id: string) => void
  onDelete?: (id: string) => void
  onNavigate?: (link: string) => void
}

function getNotificationTypeLabel(type: NotificationType): string {
  switch (type) {
    case 'recon':
      return 'Reconciliation'
    case 'agent':
      return 'Agent Task'
    case 'warning':
      return 'Discrepancy Alert'
    case 'member':
      return 'Team Activity'
    case 'system':
      return 'System Sync'
  }
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'recon':
      return <ScaleIcon className="size-5 text-emerald-600 dark:text-emerald-400" />
    case 'agent':
      return <BotIcon className="size-5 text-blue-600 dark:text-blue-400" />
    case 'warning':
      return <AlertTriangleIcon className="size-5 text-amber-600 dark:text-amber-400" />
    case 'member':
      return <UsersIcon className="size-5 text-purple-600 dark:text-purple-400" />
    case 'system':
      return <SparklesIcon className="size-5 text-sky-600 dark:text-sky-400" />
  }
}

function getNotificationIconBg(type: NotificationType) {
  switch (type) {
    case 'recon':
      return 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
    case 'agent':
      return 'bg-blue-500/10 border-blue-500/25 text-blue-600 dark:text-blue-400'
    case 'warning':
      return 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
    case 'member':
      return 'bg-purple-500/10 border-purple-500/25 text-purple-600 dark:text-purple-400'
    case 'system':
      return 'bg-sky-500/10 border-sky-500/25 text-sky-600 dark:text-sky-400'
  }
}

function getPriorityBadge(priority?: NotificationPriority) {
  if (!priority || priority === 'normal') return null

  switch (priority) {
    case 'urgent':
      return (
        <Badge variant="destructive" className="text-[11px] font-semibold px-2 py-0.5">
          Urgent Action Required
        </Badge>
      )
    case 'high':
      return (
        <Badge variant="outline" className="text-[11px] font-semibold px-2 py-0.5 border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10">
          High Priority
        </Badge>
      )
    case 'low':
      return (
        <Badge variant="secondary" className="text-[11px] font-medium px-2 py-0.5 text-muted-foreground">
          Low Priority
        </Badge>
      )
  }
}

function NotificationReaderContent({
  notification,
  onOpenChange,
  onToggleRead,
  onDelete,
  onNavigate,
  isMobile,
}: {
  notification: NotificationItem
  onOpenChange: (open: boolean) => void
  onToggleRead?: (id: string) => void
  onDelete?: (id: string) => void
  onNavigate?: (link: string) => void
  isMobile: boolean
}) {
  const handlePrimaryAction = useCallback(() => {
    if (notification.link && onNavigate) {
      onOpenChange(false)
      onNavigate(notification.link)
    }
  }, [notification.link, onNavigate, onOpenChange])

  const handleDelete = useCallback(() => {
    if (onDelete) {
      onDelete(notification.id)
      onOpenChange(false)
    }
  }, [notification.id, onDelete, onOpenChange])

  const handleToggleRead = useCallback(() => {
    if (onToggleRead) {
      onToggleRead(notification.id)
    }
  }, [notification.id, onToggleRead])

  return (
    <div className="flex flex-col gap-5">
      {/* Header Info */}
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-2xl border shadow-2xs mt-0.5',
            getNotificationIconBg(notification.type)
          )}
        >
          {getNotificationIcon(notification.type)}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className="text-[11px] font-medium">
              {getNotificationTypeLabel(notification.type)}
            </Badge>
            {getPriorityBadge(notification.priority)}
            {notification.unread ? (
              <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                Unread
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/60">
                <CheckCircle2Icon className="size-2.5 mr-1 text-emerald-500" />
                Read
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <ClockIcon className="size-3.5 shrink-0" />
              {notification.timestamp}
            </span>
            {notification.exactTime && (
              <>
                <span>•</span>
                <span>{notification.exactTime}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <Separator />

      {/* Main Body */}
      <div className="flex flex-col gap-4">
        {/* Short Summary Description */}
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Summary
          </span>
          <p className="text-sm font-medium text-foreground leading-relaxed">
            {notification.description}
          </p>
        </div>

        {/* Detailed Narrative (if available) */}
        {notification.details && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Details & Context
            </span>
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3.5 sm:p-4 text-xs text-foreground/90 leading-relaxed">
              {notification.details}
            </div>
          </div>
        )}

        {/* Key-Value Metadata Grid (if available) */}
        {notification.metadata && Object.keys(notification.metadata).length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Record Metadata
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(notification.metadata).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-xs"
                >
                  <span className="text-muted-foreground font-medium">{key}</span>
                  <span className="font-mono font-semibold text-foreground truncate max-w-[180px]">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Context Note */}
        <div className="rounded-xl border border-border/40 bg-muted/20 p-3 text-[11px] text-muted-foreground flex items-center gap-2">
          <InfoIcon className="size-4 text-primary shrink-0" />
          <span>
            Notification triggered automatically by CloseRoom real-time event pipeline.
          </span>
        </div>
      </div>

      <Separator />

      {/* Action Footer */}
      <div
        className={cn(
          'flex gap-2.5',
          isMobile
            ? 'flex-col-reverse'
            : 'flex-row items-center justify-between'
        )}
      >
        <div className="flex items-center gap-2">
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              className="text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5 cursor-pointer"
              title="Delete this notification"
            >
              <Trash2Icon className="size-3.5" />
              Delete
            </Button>
          )}

          {onToggleRead && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleRead}
              className="text-xs text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
              title={notification.unread ? 'Mark as read' : 'Mark as unread'}
            >
              {notification.unread ? (
                <>
                  <MailOpenIcon className="size-3.5" />
                  Mark as read
                </>
              ) : (
                <>
                  <MailIcon className="size-3.5" />
                  Mark as unread
                </>
              )}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs cursor-pointer flex-1 sm:flex-initial"
          >
            Close
          </Button>

          {notification.link && (
            <Button
              variant="default"
              size="sm"
              onClick={handlePrimaryAction}
              className="text-xs font-semibold gap-1.5 cursor-pointer flex-1 sm:flex-initial shadow-xs"
            >
              {notification.actionLabel || 'View Related'}
              {notification.link.startsWith('http') ? (
                <ExternalLinkIcon className="size-3.5 ml-0.5" />
              ) : (
                <ArrowRightIcon className="size-3.5 ml-0.5" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export function NotificationReader({
  notification,
  open,
  onOpenChange,
  onToggleRead,
  onDelete,
  onNavigate,
}: NotificationReaderProps) {
  const isMobile = useIsMobile()

  if (!notification) return null

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        showSwipeHandle={true}
        swipeDirection="down"
      >
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="pb-2 text-left">
            <DrawerTitle className="text-base font-bold text-foreground tracking-tight">
              {notification.title}
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              Notification details and actions for {notification.title}
            </DrawerDescription>
          </DrawerHeader>

          <div className="px-4 pb-6 overflow-y-auto max-h-[calc(90vh-6rem)]">
            <NotificationReaderContent
              notification={notification}
              onOpenChange={onOpenChange}
              onToggleRead={onToggleRead}
              onDelete={onDelete}
              onNavigate={onNavigate}
              isMobile={true}
            />
          </div>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-6 sm:p-7">
        <DialogHeader className="pb-1">
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
            {notification.title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Notification details and actions for {notification.title}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-1">
          <div className="py-1">
            <NotificationReaderContent
              notification={notification}
              onOpenChange={onOpenChange}
              onToggleRead={onToggleRead}
              onDelete={onDelete}
              onNavigate={onNavigate}
              isMobile={false}
            />
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
