import { useState } from 'react'
import { TrashIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { NewAgentSheet } from '@/components/agents/NewAgentSheet'
import { useAgentsQuery, useDeleteAgentMutation } from '@/queries/agents'
import { useAuth } from '@/hooks/useAuth'
import type { ReconciliationAgent } from '@/api/agents/types'

function AgentCard({ agent }: { agent: ReconciliationAgent }) {
  const { user } = useAuth()
  const deleteMutation = useDeleteAgentMutation()
  const [confirming, setConfirming] = useState(false)

  const canDelete = user?.role === 'controller' || user?.id === agent.createdByUserId

  const handleDelete = () => {
    if (!confirming) {
      setConfirming(true)
      return
    }
    deleteMutation.mutate(agent.id, { onSuccess: () => setConfirming(false) })
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{agent.name}</span>
            <Badge variant="outline" className="text-[11px]">
              {agent.provider === 'anthropic' ? 'Claude' : 'Grok'}
            </Badge>
          </div>
          <p className="max-w-prose text-xs text-muted-foreground line-clamp-2">
            {agent.systemPrompt}
          </p>
        </div>
        {canDelete && (
          <Button
            variant="outline"
            size="icon"
            className="shrink-0"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            <TrashIcon className={confirming ? 'text-destructive' : ''} />
            <span className="sr-only">{confirming ? 'Confirm delete' : 'Delete agent'}</span>
          </Button>
        )}
      </div>

      {/* Skills */}
      {agent.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {agent.skills.map((skill) => (
            <Badge key={skill.skillKey} variant="secondary" className="text-[11px]">
              {skill.skillLabel}
            </Badge>
          ))}
        </div>
      )}

      {confirming && (
        <p className="text-xs text-destructive">
          Click the trash icon again to confirm deletion, or click elsewhere to cancel.
        </p>
      )}
    </div>
  )
}

export function AgentsPage() {
  const { data, isLoading, isError } = useAgentsQuery()

  return (
    <DashboardShell title="Agents" actions={<NewAgentSheet />}>
      <div className="flex flex-col gap-4 px-4 lg:px-6">
        {isLoading && <p className="text-muted-foreground">Loading agents…</p>}
        {isError && <p className="text-destructive">Failed to load agents.</p>}
        {data && data.length === 0 && (
          <p className="text-muted-foreground">No agents yet. Create your first agent to get started.</p>
        )}
        {data?.map((agent) => <AgentCard key={agent.id} agent={agent} />)}
      </div>
    </DashboardShell>
  )
}
