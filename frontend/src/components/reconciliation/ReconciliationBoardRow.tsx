import { useNavigate } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { buildReconciliationSessionPath } from '@/constants/routes'
import { RECON_STATUS_BADGE_VARIANT, RECON_STATUS_LABELS } from '@/constants/reconStatus'
import type { ReconciliationSession } from '@/api/reconSessions/types'
import { AssignAgentPopover } from './AssignAgentPopover'

interface ReconciliationBoardRowProps {
  session: ReconciliationSession
  currentUserId: string
  ownerName?: string
  agentName?: string
  presenceUserIds: string[]
  accountName?: string
  accountType?: string
}

export function ReconciliationBoardRow({
  session,
  currentUserId,
  ownerName,
  agentName,
  presenceUserIds,
  accountName,
  accountType,
}: ReconciliationBoardRowProps) {
  const navigate = useNavigate()
  const isOwner = session.ownerUserId === currentUserId

  return (
    <tr
      className="cursor-pointer border-b transition-colors hover:bg-muted/30"
      onClick={() => navigate(buildReconciliationSessionPath(session.id))}
    >
      <td className="px-4 py-3">
        <span className={isOwner ? 'font-semibold' : 'font-normal'}>
          {accountName ?? session.glAccountId}
        </span>
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{accountType ?? '—'}</td>
      <td className="px-4 py-3 text-sm">
        {ownerName ? (
          <span className={isOwner ? 'font-medium' : ''}>{ownerName}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-4 py-3">
        <Badge variant={RECON_STATUS_BADGE_VARIANT[session.status]}>
          {RECON_STATUS_LABELS[session.status]}
        </Badge>
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">
        {agentName ?? (
          <span className="italic text-muted-foreground/60">No agent</span>
        )}
      </td>
      {/* Presence dots */}
      <td className="px-4 py-3">
        <div className="flex -space-x-1">
          {presenceUserIds.slice(0, 4).map((uid) => (
            <div
              key={uid}
              title={uid === currentUserId ? 'You' : uid}
              className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-primary text-[9px] font-bold text-primary-foreground"
            >
              {uid === currentUserId ? 'Y' : uid.slice(0, 1).toUpperCase()}
            </div>
          ))}
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-muted-foreground">
        {new Date(session.updatedAt).toLocaleString()}
      </td>
      {/* Stop row click from bubbling into the assign popover */}
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <AssignAgentPopover session={session} />
      </td>
    </tr>
  )
}
