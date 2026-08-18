import { useAgentsQuery } from '@/queries/agents'
import { useAssignAgentMutation } from '@/queries/reconSessions'
import type { ReconciliationSession } from '@/api/reconSessions/types'
import type { ReconciliationAgent } from '@/api/agents/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface AssignAgentPopoverProps {
  session: ReconciliationSession
}

export function AssignAgentPopover({ session }: AssignAgentPopoverProps) {
  const { data: agents } = useAgentsQuery()
  const assignMutation = useAssignAgentMutation()

  return (
    <Select
      value={session.agentId ?? ''}
      onValueChange={(agentId) => {
        if (agentId) {
          assignMutation.mutate({ sessionId: session.id, agentId })
        }
      }}
    >
      <SelectTrigger size="sm" className="w-40">
        <SelectValue placeholder="Assign agent" />
      </SelectTrigger>
      <SelectContent>
        {agents?.map((agent: ReconciliationAgent) => (
          <SelectItem key={agent.id} value={agent.id}>
            {agent.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
