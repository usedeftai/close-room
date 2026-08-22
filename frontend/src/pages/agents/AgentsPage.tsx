import { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { TrashIcon, PlusIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { BotIcon, BookOpenIcon, SparklesIcon, CodeIcon, LayersIcon, ArrowRightIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { DashboardShell } from '@/components/layout/dashboard-shell'
import { NewAgentSheet } from '@/components/agents/NewAgentSheet'
import { NewSkillSheet } from '@/components/agents/NewSkillSheet'
import { SkillDetailDialog } from '@/components/agents/skill-detail-dialog'
import { useAgentsQuery, useDeleteAgentMutation } from '@/queries/agents'
import { useSkillsQuery } from '@/queries/skills'
import { useAuth } from '@/hooks/useAuth'
import type { ReconciliationAgent, Skill } from '@/api/agents/types'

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
    <div className="flex flex-col gap-4 rounded-3xl border bg-card p-6 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BotIcon className="size-4" />
            </div>
            <span className="font-semibold text-base">{agent.name}</span>
            <Badge variant="outline" className="text-xs">
              {agent.provider === 'anthropic' ? 'Claude 3.5 Sonnet' : 'xAI Grok'}
            </Badge>
          </div>
          <p className="max-w-prose text-sm text-muted-foreground line-clamp-2 mt-1">
            {agent.systemPrompt}
          </p>
        </div>
        {canDelete && (
          <Button
            variant="outline"
            size="icon-sm"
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
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
          <span className="text-xs text-muted-foreground font-medium mr-1">Skills:</span>
          {agent.skills.map((skill) => (
            <Badge key={skill.skillKey} variant="secondary" className="text-xs">
              <SparklesIcon className="size-3 mr-1 text-primary" />
              {skill.skillLabel}
            </Badge>
          ))}
        </div>
      )}

      {confirming && (
        <p className="text-xs font-medium text-destructive">
          Click the trash icon again to confirm deletion, or click elsewhere to cancel.
        </p>
      )}
    </div>
  )
}

function SkillCard({ skill, onClick }: { skill: Skill; onClick: () => void }) {
  return (
    <div
      className="flex flex-col gap-3.5 rounded-3xl border bg-card p-6 shadow-xs transition-all hover:shadow-sm hover:border-primary/40 cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-muted text-foreground">
            <CodeIcon className="size-4 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-base">{skill.skillLabel}</span>
              <Badge
                variant={skill.source === 'built_in' ? 'secondary' : 'outline'}
                className="text-[11px]"
              >
                {skill.source === 'built_in' ? 'Built-in Rule' : 'Domain Skill'}
              </Badge>
            </div>
            <code className="text-xs text-muted-foreground font-mono">{skill.skillKey}</code>
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground">
          <ArrowRightIcon className="size-3.5" />
        </Button>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
        {skill.skillDescription}
      </p>

      {skill.promptInjection && (
        <div className="mt-1 flex items-center justify-between rounded-2xl bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground/80 flex items-center gap-1.5">
            <LayersIcon className="size-3.5 text-primary" />
            Prompt Directive Available
          </span>
          <span className="text-primary font-medium text-[11px]">View full rule →</span>
        </div>
      )}
    </div>
  )
}

export function AgentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'skills' ? 'skills' : 'library'
  const isNewAction = searchParams.get('action') === 'new'

  const [skillSearch, setSkillSearch] = useState('')
  const [skillFilter, setSkillFilter] = useState<'all' | 'built_in' | 'remote'>('all')
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null)

  const { data: agents, isLoading: isLoadingAgents, isError: isErrorAgents } = useAgentsQuery()
  const { data: skills, isLoading: isLoadingSkills, isError: isErrorSkills } = useSkillsQuery(
    skillSearch || undefined
  )

  const handleTabChange = (newTab: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('tab', newTab)
      next.delete('action')
      return next
    })
  }

  const handleNewAgentOpenChange = (open: boolean) => {
    if (!open && isNewAction) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.delete('action')
        return next
      })
    }
  }

  const handleUseSkill = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('action', 'new')
      return next
    })
  }

  const filteredSkills = useMemo(() => {
    if (!skills) return []
    if (skillFilter === 'all') return skills
    return skills.filter((s) => s.source === skillFilter)
  }, [skills, skillFilter])

  return (
    <DashboardShell title="Agents">
      <div className="flex flex-col gap-6 px-6 lg:px-8">
        <Tabs value={tab} onValueChange={handleTabChange} className="w-full">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
            <TabsList className="grid w-full sm:w-auto grid-cols-2">
              <TabsTrigger value="library" className="gap-2">
                <BotIcon className="size-4" />
                <span>Agent Library</span>
                {agents && (
                  <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] h-4">
                    {agents.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="skills" className="gap-2">
                <BookOpenIcon className="size-4" />
                <span>Rules & Skill Library</span>
                {skills && (
                  <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] h-4">
                    {skills.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: Agent Library */}
          <TabsContent value="library" className="flex flex-col gap-6 pt-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Active Reconciliation Agents</h2>
                <p className="text-sm text-muted-foreground">
                  AI agents configured to automate variance detection, journal entries, and reconciliation runs.
                </p>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <NewAgentSheet
                  open={isNewAction ? true : undefined}
                  onOpenChange={handleNewAgentOpenChange}
                />
              </div>
            </div>

            {isLoadingAgents && <p className="text-muted-foreground text-sm">Loading agents…</p>}
            {isErrorAgents && (
              <p className="text-destructive text-sm">Failed to load agents. Please try again.</p>
            )}

            {agents && agents.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed p-12 text-center bg-card/50">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3">
                  <BotIcon className="size-6" />
                </div>
                <h3 className="text-base font-semibold">No reconciliation agents yet</h3>
                <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                  Create your first agent to automatically analyze accounts, enforce rules, and propose reconciliation resolutions.
                </p>
                <div className="mt-5">
                  <NewAgentSheet
                    trigger={
                      <Button size="sm">
                        <PlusIcon />
                        Create First Agent
                      </Button>
                    }
                  />
                </div>
              </div>
            )}

            {agents && agents.length > 0 && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {agents.map((agent) => (
                  <AgentCard key={agent.id} agent={agent} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Rules & Skill Library */}
          <TabsContent value="skills" className="flex flex-col gap-6 pt-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Reconciliation Rules & Skills</h2>
                <p className="text-sm text-muted-foreground">
                  Reusable accounting logic, variance rules, and prompt injections injected into agents.
                </p>
              </div>

              {/* Search and filter controls */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    className="pl-9 h-10 rounded-xl"
                    placeholder="Search rules & skills…"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                  />
                </div>
                <NewSkillSheet />
              </div>
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-2">
              <Button
                variant={skillFilter === 'all' ? 'default' : 'outline'}
                size="xs"
                className="rounded-full"
                onClick={() => setSkillFilter('all')}
              >
                All ({skills?.length ?? 0})
              </Button>
              <Button
                variant={skillFilter === 'built_in' ? 'default' : 'outline'}
                size="xs"
                className="rounded-full"
                onClick={() => setSkillFilter('built_in')}
              >
                Built-in Rules ({skills?.filter((s) => s.source === 'built_in').length ?? 0})
              </Button>
              <Button
                variant={skillFilter === 'remote' ? 'default' : 'outline'}
                size="xs"
                className="rounded-full"
                onClick={() => setSkillFilter('remote')}
              >
                Domain Skills ({skills?.filter((s) => s.source === 'remote').length ?? 0})
              </Button>
            </div>

            {isLoadingSkills && <p className="text-muted-foreground text-sm">Loading skills…</p>}
            {isErrorSkills && (
              <p className="text-destructive text-sm">Failed to load rules & skills.</p>
            )}

            {filteredSkills.length === 0 && !isLoadingSkills && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed p-10 text-center bg-card/50">
                <p className="text-sm text-muted-foreground">
                  No skills or rules match your search "{skillSearch}".
                </p>
                <div className="mt-4">
                  <NewSkillSheet
                    trigger={
                      <Button size="sm" className="gap-1.5 cursor-pointer">
                        <PlusIcon className="size-4" />
                        Create Rule & Skill
                      </Button>
                    }
                  />
                </div>
              </div>
            )}

            {filteredSkills.length > 0 && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredSkills.map((skill) => (
                  <SkillCard
                    key={skill.skillKey}
                    skill={skill}
                    onClick={() => setSelectedSkill(skill)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <SkillDetailDialog
        skill={selectedSkill}
        open={selectedSkill !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSkill(null)
        }}
        onUseSkill={handleUseSkill}
      />
    </DashboardShell>
  )
}
