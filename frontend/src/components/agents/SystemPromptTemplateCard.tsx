import { cn } from '@/lib/utils'
import type { AgentTemplate } from '@/constants/agentTemplates'

interface SystemPromptTemplateCardProps {
  template: AgentTemplate
  selected: boolean
  onSelect: () => void
}

export function SystemPromptTemplateCard({
  template,
  selected,
  onSelect,
}: SystemPromptTemplateCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/50',
        selected ? 'border-primary bg-primary/5' : 'border-border bg-background',
      )}
    >
      <p className="text-sm font-medium">{template.label}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{template.description}</p>
    </button>
  )
}
