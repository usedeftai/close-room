import { CodeIcon, LayersIcon, SparklesIcon } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Skill } from '@/api/agents/types'

interface SkillDetailDialogProps {
  skill: Skill | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUseSkill?: (skill: Skill) => void
}

export function SkillDetailDialog({
  skill,
  open,
  onOpenChange,
  onUseSkill,
}: SkillDetailDialogProps) {
  if (!skill) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-2xs">
              <CodeIcon className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-lg font-bold tracking-tight">
                  {skill.skillLabel}
                </DialogTitle>
                <Badge
                  variant={skill.source === 'built_in' ? 'secondary' : 'outline'}
                  className="text-xs"
                >
                  {skill.source === 'built_in' ? 'Built-in Rule' : 'Domain Skill'}
                </Badge>
              </div>
              <DialogDescription className="text-xs font-mono text-muted-foreground mt-0.5">
                {skill.skillKey}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-2">
          <div className="flex flex-col gap-4 py-2">
            {/* Description */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Description & Purpose
              </span>
              <p className="text-sm text-foreground leading-relaxed">
                {skill.skillDescription}
              </p>
            </div>

            {/* Prompt Injection / Rule Directive */}
            {skill.promptInjection && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <LayersIcon className="size-3.5 text-primary" />
                  Prompt Injection & Rule Directives
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
                  <ScrollArea className="max-h-52">
                    <pre className="font-mono text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                      {skill.promptInjection}
                    </pre>
                  </ScrollArea>
                </div>
              </div>
            )}

            {/* Integration note */}
            <div className="rounded-2xl border border-border/40 bg-muted/20 p-3.5 text-xs text-muted-foreground flex items-center gap-2.5">
              <SparklesIcon className="size-4 text-primary shrink-0" />
              <span>
                When attached to an agent, these instructions are automatically injected into the LLM system context during reconciliation passes.
              </span>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 sm:gap-3">
          <DialogClose render={<Button variant="outline">Close</Button>} />
          {onUseSkill && (
            <Button
              onClick={() => {
                onUseSkill(skill)
                onOpenChange(false)
              }}
            >
              <SparklesIcon className="size-4 mr-1.5" />
              Create Agent with Skill
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
