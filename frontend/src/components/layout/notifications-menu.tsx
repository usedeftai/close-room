'use client'

import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router'
import {
  BellIcon,
  CheckCheckIcon,
  CheckIcon,
  Trash2Icon,
  ExternalLinkIcon,
  ClockIcon,
  BellOffIcon,
  BotIcon,
  UsersIcon,
  AlertTriangleIcon,
  SparklesIcon,
  ScaleIcon,
} from 'lucide-react'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'
import {
  NotificationReader,
  type NotificationItem,
  type NotificationType,
} from './notification-reader'

export type { NotificationItem, NotificationType }

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Batch reconciliation finished',
    description: '1,420 transactions reconciled with 99.8% automatic match rate.',
    details: 'The batch reconciliation pipeline for Session #104 completed across 3 financial bank feeds (JPMorgan Chase, Stripe, Silicon Valley Bank). 1,417 items matched with high confidence (>98%), and 3 transactions were flagged for minor variance inspection. Total processed ledger volume: $3,482,910.00.',
    timestamp: '5m ago',
    exactTime: 'Aug 25, 2026 at 1:27 PM',
    unread: true,
    type: 'recon',
    priority: 'normal',
    link: ROUTES.reconciliation,
    actionLabel: 'Open Reconciliation',
    metadata: {
      'Batch ID': '#REC-8921',
      'Processed Count': '1,420 txns',
      'Match Accuracy': '99.8%',
      'Execution Time': '1.4s',
      'Total Volume': '$3,482,910.00',
    },
  },
  {
    id: 'notif-2',
    title: 'Agent task complete',
    description: 'Financial Analysis Agent generated the Q3 reconciliation summary report.',
    details: 'The autonomous Financial Analysis Agent finished synthesizing revenue variances, cash flow positions, and ledger discrepancies for Q3 close. The executive summary report and structured audit trail have been generated and appended to the current close cycle.',
    timestamp: '32m ago',
    exactTime: 'Aug 25, 2026 at 1:00 PM',
    unread: true,
    type: 'agent',
    priority: 'normal',
    link: ROUTES.agents,
    actionLabel: 'View Agent Workspace',
    metadata: {
      'Agent Name': 'Financial Analysis v2',
      'Model': 'Claude 3.7 Sonnet',
      'Tokens Used': '4,210',
      'Confidence': '99.4%',
      'Runtime': '48s',
    },
  },
  {
    id: 'notif-3',
    title: 'Discrepancy flagged',
    description: 'Manual review required for $12,450 unmatched wire transfer in Session #104.',
    details: 'An inbound wire transfer of $12,450.00 from Apex Holdings LLC could not be automatically reconciled against open accounts receivable invoices. The system detected 2 candidate invoices with 82% similarity matching account reference #INV-4902.',
    timestamp: '2h ago',
    exactTime: 'Aug 25, 2026 at 11:32 AM',
    unread: true,
    type: 'warning',
    priority: 'high',
    link: ROUTES.reconciliation,
    actionLabel: 'Review Discrepancies',
    metadata: {
      'Discrepancy Amount': '$12,450.00',
      'Counterparty': 'Apex Holdings LLC',
      'Target Session': 'Session #104',
      'Flag Reason': 'Invoice ID Mismatch',
      'Action Required': 'Manual Clearance',
    },
  },
  {
    id: 'notif-4',
    title: 'New team member',
    description: 'Sarah Chen accepted workspace invitation and joined as Admin.',
    details: 'Sarah Chen (sarah.chen@acme-corp.com) has accepted the workspace invitation, activated hardware key 2FA, and been granted full Workspace Administrator privileges on the production audit instance.',
    timestamp: '1d ago',
    exactTime: 'Aug 24, 2026 at 2:15 PM',
    unread: false,
    type: 'member',
    priority: 'low',
    link: ROUTES.members,
    actionLabel: 'Manage Members',
    metadata: {
      'Member Name': 'Sarah Chen',
      'Email': 'sarah.chen@acme-corp.com',
      'Assigned Role': 'Workspace Admin',
      'Invited By': 'Alex Rivera',
      '2FA Status': 'Enforced (FIDO2)',
    },
  },
  {
    id: 'notif-5',
    title: 'System sync complete',
    description: 'Ledger records synced with ERP accounting feeds with 0 errors.',
    details: 'Bidirectional synchronization with NetSuite ERP enterprise feeds completed successfully. 8,924 journal entries and multi-currency exchange snapshots were validated and cryptographically stamped into the immutable audit record.',
    timestamp: '2d ago',
    exactTime: 'Aug 23, 2026 at 9:00 AM',
    unread: false,
    type: 'system',
    priority: 'normal',
    link: ROUTES.dashboard,
    actionLabel: 'View Dashboard',
    metadata: {
      'Target System': 'NetSuite ERP',
      'Records Synced': '8,924 entries',
      'Errors': '0',
      'Sync Duration': '3.2s',
      'Audit Hash': 'sha256:7f8a91c...',
    },
  },
]

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'recon':
      return <ScaleIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
    case 'agent':
      return <BotIcon className="size-4 text-blue-600 dark:text-blue-400" />
    case 'warning':
      return <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-400" />
    case 'member':
      return <UsersIcon className="size-4 text-purple-600 dark:text-purple-400" />
    case 'system':
      return <SparklesIcon className="size-4 text-sky-600 dark:text-sky-400" />
  }
}

function getNotificationIconBg(type: NotificationType) {
  switch (type) {
    case 'recon':
      return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
    case 'agent':
      return 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400'
    case 'warning':
      return 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
    case 'member':
      return 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400'
    case 'system':
      return 'bg-sky-500/10 border-sky-500/20 text-sky-600 dark:text-sky-400'
  }
}

interface NotificationsListContentProps {
  notifications: NotificationItem[]
  displayedNotifications: NotificationItem[]
  unreadCount: number
  filter: 'all' | 'unread'
  onFilterChange: (filter: 'all' | 'unread') => void
  onMarkAllAsRead: () => void
  onClearAll: () => void
  onNotificationClick: (item: NotificationItem) => void
  onDeleteNotification: (id: string, e: React.MouseEvent) => void
  isMobile?: boolean
}

function NotificationsListContent({
  notifications,
  displayedNotifications,
  unreadCount,
  filter,
  onFilterChange,
  onMarkAllAsRead,
  onClearAll,
  onNotificationClick,
  onDeleteNotification,
  isMobile = false,
}: NotificationsListContentProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3.5 shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Notifications
          </h2>
          {unreadCount > 0 ? (
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-semibold bg-primary/10 text-primary border-primary/20">
              {unreadCount} new
            </Badge>
          ) : (
            <span className="text-[11px] text-muted-foreground">All caught up</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={onMarkAllAsRead}
              className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1 px-2 cursor-pointer"
              title="Mark all notifications as read"
            >
              <CheckCheckIcon className="size-3.5" />
              <span className="hidden sm:inline">Mark all read</span>
            </Button>
          )}
          {notifications.length > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={onClearAll}
              className="h-7 text-xs text-muted-foreground hover:text-destructive px-2 cursor-pointer"
              title="Clear all notifications"
            >
              <Trash2Icon className="size-3.5" />
              <span className="sr-only">Clear all</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      {notifications.length > 0 && (
        <div className="flex items-center gap-1 border-b border-border/40 bg-muted/20 px-3 py-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
              filter === 'all'
                ? 'bg-background text-foreground shadow-2xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('unread')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
              filter === 'unread'
                ? 'bg-background text-foreground shadow-2xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>
      )}

      {/* List of notifications */}
      <div
        className={cn(
          'overflow-y-auto divide-y divide-border/40',
          isMobile ? 'max-h-[55vh]' : 'max-h-[380px]'
        )}
      >
        {displayedNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-muted/50 border border-border/40 text-muted-foreground mb-3">
              {filter === 'unread' ? (
                <CheckIcon className="size-5 text-emerald-500" />
              ) : (
                <BellOffIcon className="size-5" />
              )}
            </div>
            <p className="text-sm font-medium text-foreground">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
            <p className="text-xs text-muted-foreground max-w-[240px] mt-1">
              {filter === 'unread'
                ? "You've read all your recent notifications."
                : 'Reconciliation batches, agent runs, and alerts will appear here.'}
            </p>
          </div>
        ) : (
          displayedNotifications.map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onNotificationClick(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onNotificationClick(item)
                }
              }}
              className={cn(
                'group relative flex items-start gap-3 p-3.5 text-left transition-colors cursor-pointer outline-hidden focus-visible:bg-muted/50 active:scale-[0.99]',
                item.unread
                  ? 'bg-primary/5 hover:bg-primary/10'
                  : 'hover:bg-muted/40'
              )}
            >
              {/* Type Icon Badge */}
              <div
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-xl border mt-0.5',
                  getNotificationIconBg(item.type)
                )}
              >
                {getNotificationIcon(item.type)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pr-6">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {item.title}
                  </p>
                  {item.unread && (
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
                <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted-foreground/80">
                  <span className="flex items-center gap-1">
                    <ClockIcon className="size-3 shrink-0" />
                    {item.timestamp}
                  </span>
                  <span className="text-muted-foreground/60">•</span>
                  <span className="flex items-center gap-0.5 text-primary hover:underline font-medium">
                    Read full report
                    <ExternalLinkIcon className="size-2.5 ml-0.5" />
                  </span>
                </div>
              </div>

              {/* Individual Action (Dismiss) */}
              <button
                type="button"
                onClick={(e) => onDeleteNotification(item.id, e)}
                aria-label="Dismiss notification"
                className="absolute top-3.5 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 cursor-pointer"
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground shrink-0">
          <span className="text-[11px]">Click any notification to view details</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllAsRead}
              className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function NotificationTriggerButton({
  unreadCount,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { unreadCount: number }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(
        'relative size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors',
        className
      )}
      aria-label={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread alert${unreadCount > 1 ? 's' : ''}`
          : 'Notifications'
      }
      title="Notifications"
      {...props}
    >
      <BellIcon className="size-[1.15rem]" />
      {unreadCount > 0 && (
        <span className="absolute top-2 right-2 flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-primary" />
        </span>
      )}
      <span className="sr-only">Notifications</span>
    </Button>
  )
}

export function NotificationsMenu() {
  const isMobile = useIsMobile()
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null)
  const [readerOpen, setReaderOpen] = useState(false)
  const navigate = useNavigate()

  const selectedNotification = useMemo(
    () => notifications.find((n) => n.id === selectedNotificationId) ?? null,
    [notifications, selectedNotificationId]
  )

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  )

  const displayedNotifications = useMemo(() => {
    if (filter === 'unread') {
      return notifications.filter((n) => n.unread)
    }
    return notifications
  }, [notifications, filter])

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    )
  }, [])

  const toggleReadStatus = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: !item.unread } : item))
    )
  }, [])

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
  }, [])

  const deleteNotification = useCallback((id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    setNotifications((prev) => prev.filter((item) => item.id !== id))
    setSelectedNotificationId((current) => (current === id ? null : current))
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
    setSelectedNotificationId(null)
    setReaderOpen(false)
  }, [])

  const handleNotificationClick = useCallback(
    (item: NotificationItem) => {
      markAsRead(item.id)
      setSelectedNotificationId(item.id)
      setMenuOpen(false)
      setReaderOpen(true)
    },
    [markAsRead]
  )

  const handleNavigate = useCallback(
    (link: string) => {
      setReaderOpen(false)
      if (link.startsWith('http')) {
        window.open(link, '_blank', 'noopener,noreferrer')
      } else {
        navigate(link)
      }
    },
    [navigate]
  )

  return (
    <>
      {isMobile ? (
        /* Mobile: Notification List Drawer (Bottom Sheet) */
        <Drawer
          open={menuOpen}
          onOpenChange={setMenuOpen}
          showSwipeHandle={true}
          swipeDirection="down"
        >
          <DrawerTrigger render={<NotificationTriggerButton unreadCount={unreadCount} />} />
          <DrawerContent className="max-h-[85vh]">
            <DrawerHeader className="sr-only">
              <DrawerTitle>Notifications</DrawerTitle>
              <DrawerDescription>
                View all your reconciliation updates and workspace notifications
              </DrawerDescription>
            </DrawerHeader>
            <NotificationsListContent
              notifications={notifications}
              displayedNotifications={displayedNotifications}
              unreadCount={unreadCount}
              filter={filter}
              onFilterChange={setFilter}
              onMarkAllAsRead={markAllAsRead}
              onClearAll={clearAll}
              onNotificationClick={handleNotificationClick}
              onDeleteNotification={deleteNotification}
              isMobile={true}
            />
          </DrawerContent>
        </Drawer>
      ) : (
        /* Desktop: Notification List Dropdown / Popover */
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger render={<NotificationTriggerButton unreadCount={unreadCount} />} />
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-[400px] overflow-hidden rounded-2xl border border-border/80 bg-background/95 backdrop-blur-xl p-0 shadow-2xl ring-1 ring-foreground/5"
          >
            <NotificationsListContent
              notifications={notifications}
              displayedNotifications={displayedNotifications}
              unreadCount={unreadCount}
              filter={filter}
              onFilterChange={setFilter}
              onMarkAllAsRead={markAllAsRead}
              onClearAll={clearAll}
              onNotificationClick={handleNotificationClick}
              onDeleteNotification={deleteNotification}
              isMobile={false}
            />
          </PopoverContent>
        </Popover>
      )}

      {/* Reader Modal: Dialog (Desktop) / Drawer (Mobile) */}
      <NotificationReader
        notification={selectedNotification}
        open={readerOpen}
        onOpenChange={setReaderOpen}
        onToggleRead={toggleReadStatus}
        onDelete={deleteNotification}
        onNavigate={handleNavigate}
      />
    </>
  )
}
