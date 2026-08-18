import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RECON_STATUS_BADGE_VARIANT, RECON_STATUS_LABELS } from '@/constants/reconStatus'
import type { ReconciliationSession } from '@/api/reconSessions/types'
import type { ReconciliationAgent } from '@/api/agents/types'
import type { Role } from '@/constants/roles'
import { usePatchSessionStatusMutation } from '@/queries/reconSessions'
import { ForkSessionDialog } from './ForkSessionDialog'

interface ReconciliationSessionSidebarProps {
  session: ReconciliationSession
  agent?: ReconciliationAgent
  currentUserRole?: Role
}

export function ReconciliationSessionSidebar({
  session,
  agent,
  currentUserRole,
}: ReconciliationSessionSidebarProps) {
  const statusMutation = usePatchSessionStatusMutation()

  return (
    <aside className="flex w-56 shrink-0 flex-col gap-4 rounded-lg border p-4">
      {/* Session info */}
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</p>
        <Badge variant={RECON_STATUS_BADGE_VARIANT[session.status]} className="w-fit">
          {RECON_STATUS_LABELS[session.status]}
        </Badge>
      </div>

      {/* Agent info */}
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Agent</p>
        {agent ? (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">{agent.name}</span>
            <Badge variant="outline" className="w-fit text-[10px]">
              {agent.provider === 'anthropic' ? 'Claude' : 'Grok'}
            </Badge>
            {agent.skills.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {agent.skills.map((s) => (
                  <Badge key={s.skillKey} variant="secondary" className="text-[10px]">
                    {s.skillLabel}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        ) : (
          <span className="text-sm text-muted-foreground italic">No agent assigned</span>
        )}
      </div>

      {/* Status actions */}
      <div className="flex flex-col gap-2 border-t pt-3">
        {(session.status === 'in_progress' || session.status === 'flagged') && (
          <Button
            size="sm"
            variant="outline"
            disabled={statusMutation.isPending}
            onClick={() =>
              statusMutation.mutate({ sessionId: session.id, status: 'ready_for_review' })
            }
          >
            Mark Ready for Review
          </Button>
        )}
        {session.status === 'ready_for_review' && currentUserRole === 'controller' && (
          <Button
            size="sm"
            disabled={statusMutation.isPending}
            onClick={() =>
              statusMutation.mutate({ sessionId: session.id, status: 'certified' })
            }
          >
            Certify
          </Button>
        )}
      </div>

      {/* Fork */}
      <div className="border-t pt-3">
        <ForkSessionDialog sessionId={session.id} />
      </div>
    </aside>
  )
}
