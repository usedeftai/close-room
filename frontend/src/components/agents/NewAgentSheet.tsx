import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AGENT_TEMPLATES } from '@/constants/agentTemplates'
import type { Skill } from '@/api/agents/types'
import type { ProviderName } from '@/api/agents/types'
import { useCreateAgentMutation } from '@/queries/agents'
import { SystemPromptTemplateCard } from './SystemPromptTemplateCard'
import { SkillPickerPanel } from './SkillPickerPanel'

type Step = 'basics' | 'prompt' | 'skills'

export function NewAgentSheet() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>('basics')

  // Form state
  const [name, setName] = useState('')
  const [provider, setProvider] = useState<ProviderName>('anthropic')
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string | null>(null)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<Map<string, Skill>>(new Map())

  const createMutation = useCreateAgentMutation()

  const handleTemplateSelect = (key: string) => {
    const template = AGENT_TEMPLATES.find((t) => t.key === key)
    if (!template) return
    setSelectedTemplateKey(key)
    setSystemPrompt(template.systemPrompt)
  }

  const handleSkillToggle = (skill: Skill) => {
    setSelectedSkills((prev) => {
      const next = new Map(prev)
      if (next.has(skill.skillKey)) {
        next.delete(skill.skillKey)
      } else {
        next.set(skill.skillKey, skill)
      }
      return next
    })
  }

  const handleCreate = () => {
    if (!name.trim() || !systemPrompt.trim()) return
    createMutation.mutate(
      {
        name: name.trim(),
        provider,
        systemPrompt: systemPrompt.trim(),
        skills: Array.from(selectedSkills.values()).map((s) => ({
          skillKey: s.skillKey,
          skillLabel: s.skillLabel,
          skillDescription: s.skillDescription,
          promptInjection: s.promptInjection,
        })),
      },
      {
        onSuccess: () => {
          setOpen(false)
          setName('')
          setProvider('anthropic')
          setSelectedTemplateKey(null)
          setSystemPrompt('')
          setSelectedSkills(new Map())
          setStep('basics')
        },
      },
    )
  }

  const canCreate = name.trim().length > 0 && systemPrompt.trim().length > 0

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" />}>
        <PlusIcon />
        New Agent
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Create Agent</SheetTitle>
          <SheetDescription>Configure a reusable AI agent for your reconciliations.</SheetDescription>
        </SheetHeader>

        <Tabs value={step} onValueChange={(v) => setStep(v as Step)} className="flex flex-1 flex-col gap-4 overflow-hidden">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basics">1. Basics</TabsTrigger>
            <TabsTrigger value="prompt">2. Prompt</TabsTrigger>
            <TabsTrigger value="skills">3. Skills</TabsTrigger>
          </TabsList>

          {/* Step 1: Name + Provider */}
          <TabsContent value="basics" className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="agent-name">Agent Name</Label>
              <Input
                id="agent-name"
                placeholder="e.g. Variance Analyst — Q3"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>LLM Provider</Label>
              <div className="flex gap-2">
                {(['anthropic', 'grok'] as ProviderName[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProvider(p)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      provider === p ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    {p === 'anthropic' ? 'Anthropic Claude' : 'xAI Grok'}
                  </button>
                ))}
              </div>
            </div>
            <Button className="mt-auto" onClick={() => setStep('prompt')} disabled={!name.trim()}>
              Next: System Prompt →
            </Button>
          </TabsContent>

          {/* Step 2: System Prompt */}
          <TabsContent value="prompt" className="flex flex-col gap-4 overflow-y-auto">
            <p className="text-sm text-muted-foreground">Choose a template or start from scratch.</p>
            <div className="flex flex-col gap-2">
              {AGENT_TEMPLATES.map((t) => (
                <SystemPromptTemplateCard
                  key={t.key}
                  template={t}
                  selected={selectedTemplateKey === t.key}
                  onSelect={() => handleTemplateSelect(t.key)}
                />
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="system-prompt">System Prompt</Label>
              <textarea
                id="system-prompt"
                className="min-h-32 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
                placeholder="Describe how this agent should behave…"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
              />
            </div>
            <Button onClick={() => setStep('skills')} disabled={!systemPrompt.trim()}>
              Next: Skills →
            </Button>
          </TabsContent>

          {/* Step 3: Skills */}
          <TabsContent value="skills" className="flex flex-col gap-4 overflow-hidden">
            <SkillPickerPanel
              selectedKeys={new Set(selectedSkills.keys())}
              onToggle={handleSkillToggle}
            />
            <Button
              className="mt-auto"
              onClick={handleCreate}
              disabled={!canCreate || createMutation.isPending}
            >
              {createMutation.isPending ? 'Creating…' : 'Create Agent'}
            </Button>
            {createMutation.isError && (
              <p className="text-sm text-destructive">Failed to create agent. Please try again.</p>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
