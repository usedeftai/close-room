import { useState, type ReactNode } from 'react'
import { PlusIcon } from '@phosphor-icons/react'
import { SparklesIcon, LayersIcon, CodeIcon, CheckIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useCreateSkillMutation } from '@/queries/skills'
import type { Skill, SkillCreate } from '@/api/agents/types'

interface NewSkillSheetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: ReactNode
  onCreated?: (skill: Skill) => void
}

const TEMPLATE_PRESETS = [
  {
    label: 'Variance Threshold',
    desc: 'Flag variances over 5% or $10k',
    prompt:
      'Flag any variance exceeding $10,000 or 5.0% between the general ledger balance and the supporting subledger. Request supporting invoice documentation or ledger entry memos.',
  },
  {
    label: 'Accrual Reversal',
    desc: 'Verify monthly accrual reversals',
    prompt:
      'Check that any prior-period expense accrual above $5,000 has a corresponding auto-reversal entry in the first 5 business days of the current close cycle.',
  },
  {
    label: 'FX Revaluation',
    desc: 'Spot rate discrepancy check',
    prompt:
      'Verify that all foreign currency monetary asset and liability balances are revalued using the official month-end spot rates. Propose an unrealized FX gain/loss adjustment if a discrepancy exists.',
  },
]

function slugifyKey(label: string): string {
  const clean = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return clean ? `rule__${clean}` : ''
}

export function NewSkillSheet({
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
  onCreated,
}: NewSkillSheetProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = (val: boolean) => {
    if (!isControlled) setInternalOpen(val)
    setControlledOpen?.(val)
  }

  const [label, setLabel] = useState('')
  const [customKey, setCustomKey] = useState('')
  const [isCustomKeyEdited, setIsCustomKeyEdited] = useState(false)
  const [description, setDescription] = useState('')
  const [promptInjection, setPromptInjection] = useState('')
  const [source, setSource] = useState<'remote' | 'built_in'>('remote')

  const createMutation = useCreateSkillMutation()

  const derivedKey = isCustomKeyEdited ? customKey : slugifyKey(label)

  const handleLabelChange = (val: string) => {
    setLabel(val)
    if (!isCustomKeyEdited) {
      setCustomKey(slugifyKey(val))
    }
  }

  const resetForm = () => {
    setLabel('')
    setCustomKey('')
    setIsCustomKeyEdited(false)
    setDescription('')
    setPromptInjection('')
    setSource('remote')
  }

  const handleApplyPreset = (prompt: string) => {
    setPromptInjection(prompt)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim() || !derivedKey.trim()) return

    const payload: SkillCreate = {
      skillKey: derivedKey.trim(),
      skillLabel: label.trim(),
      skillDescription: description.trim(),
      promptInjection: promptInjection.trim(),
      source,
    }

    createMutation.mutate(payload, {
      onSuccess: (data) => {
        toast.success(`Skill "${payload.skillLabel}" created successfully!`)
        onCreated?.(data)
        resetForm()
        setOpen(false)
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to create skill')
      },
    })
  }

  const isValid = label.trim().length >= 3 && derivedKey.trim().length >= 3

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {trigger ? (
        <SheetTrigger render={trigger as React.ReactElement} />
      ) : (
        <SheetTrigger render={<Button size="sm" className="gap-1.5 cursor-pointer"><PlusIcon className="size-4" /> New Rule / Skill</Button>} />
      )}

      <SheetContent
        side="right"
        className="w-full sm:max-w-lg flex flex-col p-6 overflow-hidden gap-0"
      >
        <SheetHeader className="pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-2xs">
              <SparklesIcon className="size-5" />
            </div>
            <div>
              <SheetTitle className="text-lg font-bold tracking-tight">Create Rule & Skill</SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                Define reusable accounting logic, variance rules, or LLM prompt directives.
              </SheetDescription>
            </div>
          </div>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-4" />
                <span className="sr-only">Close</span>
              </Button>
            }
          />
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden min-h-0 pt-4">
          <ScrollArea className="flex-1 min-h-0 pr-3">
            <div className="flex flex-col gap-5 pb-6">
              {/* Skill Label */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="skill-label" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Rule / Skill Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="skill-label"
                  placeholder="e.g. Accrual Discrepancy Validator"
                  value={label}
                  onChange={(e) => handleLabelChange(e.target.value)}
                  className="rounded-xl h-10"
                  required
                />
              </div>

              {/* Skill Key */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="skill-key" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Identifier Key <span className="text-destructive">*</span>
                  </Label>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {derivedKey ? derivedKey : 'rule__identifier'}
                  </span>
                </div>
                <div className="relative">
                  <CodeIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    id="skill-key"
                    placeholder="rule__accrual_discrepancy"
                    value={derivedKey}
                    onChange={(e) => {
                      setIsCustomKeyEdited(true)
                      setCustomKey(e.target.value)
                    }}
                    className="pl-9 font-mono text-xs rounded-xl h-10"
                    required
                  />
                </div>
              </div>

              {/* Source / Category Toggle */}
              <div className="flex flex-col gap-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Skill Type / Category
                </Label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSource('remote')}
                    className={`flex-1 rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition-all cursor-pointer shadow-2xs ${
                      source === 'remote'
                        ? 'border-primary bg-primary/5 text-primary font-semibold'
                        : 'border-border text-muted-foreground hover:bg-muted/50'
                    }`}
                  >
                    Domain Skill
                  </button>
                  <button
                    type="button"
                    onClick={() => setSource('built_in')}
                    className={`flex-1 rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition-all cursor-pointer shadow-2xs ${
                      source === 'built_in'
                        ? 'border-primary bg-primary/5 text-primary font-semibold'
                        : 'border-border text-muted-foreground hover:bg-muted/50'
                    }`}
                  >
                    Built-in Rule
                  </button>
                </div>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="skill-desc" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Description & Purpose
                </Label>
                <Input
                  id="skill-desc"
                  placeholder="Summary of what this rule or skill checks…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-xl h-10"
                />
              </div>

              {/* Prompt Injection / Rule Directives */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="prompt-injection" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <LayersIcon className="size-3.5 text-primary" />
                    LLM Prompt Directive
                  </Label>
                  <span className="text-[11px] text-muted-foreground">Injected into agent context</span>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground">Insert preset template:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {TEMPLATE_PRESETS.map((tp) => (
                      <Button
                        key={tp.label}
                        type="button"
                        variant="outline"
                        size="xs"
                        className="rounded-xl text-[11px] h-7 px-2.5 cursor-pointer hover:border-primary/50"
                        onClick={() => handleApplyPreset(tp.prompt)}
                      >
                        <SparklesIcon className="size-3 mr-1 text-primary" />
                        {tp.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <textarea
                  id="prompt-injection"
                  rows={5}
                  className="min-h-28 w-full rounded-2xl border border-border bg-background p-3 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring resize-y leading-relaxed font-mono"
                  placeholder="Instructions for the agent: e.g. Flag any variance exceeding $10,000 or 5.0%..."
                  value={promptInjection}
                  onChange={(e) => setPromptInjection(e.target.value)}
                />
              </div>
            </div>
          </ScrollArea>

          <SheetFooter className="pt-4 border-t border-border/70 shrink-0 gap-2 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm()
                setOpen(false)
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isValid || createMutation.isPending}
              className="gap-1.5"
            >
              {createMutation.isPending ? (
                'Creating…'
              ) : (
                <>
                  <CheckIcon className="size-4" />
                  Create Rule & Skill
                </>
              )}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
