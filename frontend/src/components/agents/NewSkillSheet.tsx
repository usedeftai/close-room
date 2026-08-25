import { useState, type ReactNode } from 'react'
import { Sparkles, Layers, Code, Check, X, Wand2, RefreshCw, ArrowRight, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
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
import { useCreateSkillMutation, useGenerateSkillMutation } from '@/queries/skills'
import type { ProviderName, Skill, SkillCreate } from '@/api/agents/types'
import { cn } from '@/lib/utils'

interface NewSkillSheetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: ReactNode
  onCreated?: (skill: Skill) => void
  defaultMode?: 'ai' | 'manual'
}

const AI_PROMPT_SUGGESTIONS = [
  {
    title: 'Intercompany Elimination',
    prompt:
      'Validate intercompany receivables and payables between parent and foreign subsidiaries. Flag currency spot rate discrepancies and unrecorded settlements exceeding $50.',
  },
  {
    title: 'Stripe Fee & Settlement',
    prompt:
      'Audit Stripe merchant payouts against bank checking deposits. Verify merchant processing fee rates (2.9% + $0.30) and flag batch timing delays over 2 business days.',
  },
  {
    title: 'AP Accrual Reversal',
    prompt:
      'Check that prior-month expense accruals over $5,000 have an auto-reversing journal entry posted within the first 5 business days of the current close cycle.',
  },
  {
    title: 'Unapplied Cash Receipt',
    prompt:
      'Match incoming customer wire payments against open accounts receivable invoices, flagging unmatched cash receipts older than 48 hours for manual allocation.',
  },
  {
    title: 'FX Spot Revaluation',
    prompt:
      'Revalue all foreign currency monetary assets and liabilities using month-end spot rates, and calculate unrealized FX gain/loss adjustments.',
  },
]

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
  defaultMode = 'ai',
}: NewSkillSheetProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : internalOpen
  const setOpen = (val: boolean) => {
    if (!isControlled) setInternalOpen(val)
    setControlledOpen?.(val)
  }

  // Active Creation Mode: AI Generator vs Manual Config
  const [mode, setMode] = useState<'ai' | 'manual'>(defaultMode)

  // In AI mode: Step 1 ('intent') vs Step 2 ('review')
  const [aiStep, setAiStep] = useState<'intent' | 'review'>('intent')

  // AI Generator state
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiProvider, setAiProvider] = useState<ProviderName>('anthropic')

  // Skill Form state
  const [label, setLabel] = useState('')
  const [customKey, setCustomKey] = useState('')
  const [isCustomKeyEdited, setIsCustomKeyEdited] = useState(false)
  const [description, setDescription] = useState('')
  const [promptInjection, setPromptInjection] = useState('')
  const source = 'remote'

  const createMutation = useCreateSkillMutation()
  const generateMutation = useGenerateSkillMutation()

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
    setAiPrompt('')
    setAiStep('intent')
    setMode(defaultMode)
  }

  const handleApplyPreset = (prompt: string) => {
    setPromptInjection(prompt)
  }

  const handleGenerateWithAI = () => {
    if (!aiPrompt.trim() || generateMutation.isPending) return

    generateMutation.mutate(
      { prompt: aiPrompt.trim(), provider: aiProvider },
      {
        onSuccess: (draft) => {
          setLabel(draft.skillLabel)
          setCustomKey(draft.skillKey)
          setIsCustomKeyEdited(true)
          setDescription(draft.skillDescription)
          setPromptInjection(draft.promptInjection)
          setAiStep('review')
          toast.success('Skill drafted by AI! Review and customize below.')
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : 'AI generation failed')
        },
      }
    )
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
    <Sheet
      open={open}
      onOpenChange={(val) => {
        if (!val) resetForm()
        setOpen(val)
      }}
    >
      {trigger ? (
        <SheetTrigger render={trigger as React.ReactElement} />
      ) : (
        <SheetTrigger
          render={
            <Button size="sm" className="gap-1.5 cursor-pointer">
              <Sparkles className="size-4 text-primary-foreground/90" />
              <span>Create Skill</span>
            </Button>
          }
        />
      )}

      <SheetContent
        side="right"
        className="w-full sm:max-w-xl flex flex-col p-6 overflow-hidden gap-0 bg-card shadow-2xl border-l border-border"
      >
        {/* Header */}
        <SheetHeader className="pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-2xs">
              <Sparkles className="size-5" />
            </div>
            <div>
              <SheetTitle className="text-lg font-bold tracking-tight">
                Create Reconciliation Skill
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                {mode === 'ai'
                  ? aiStep === 'intent'
                    ? 'Step 1 of 2 · Define rule intent with AI'
                    : 'Step 2 of 2 · Review & save drafted parameters'
                  : 'Define reusable accounting logic and prompt directives manually.'}
              </SheetDescription>
            </div>
          </div>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
                <span className="sr-only">Close</span>
              </Button>
            }
          />
        </SheetHeader>

        {/* Mode Toggle (AI Copilot vs Manual Builder) */}
        <div className="pt-4 pb-1 shrink-0">
          <div className="flex rounded-2xl bg-muted/40 p-1 border border-border/60">
            <button
              type="button"
              onClick={() => setMode('ai')}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-xl py-1.5 text-xs font-semibold transition-all cursor-pointer',
                mode === 'ai'
                  ? 'bg-background text-foreground shadow-2xs border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Sparkles className="size-3.5 text-primary" />
              <span>AI Skill Copilot</span>
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px] h-4 bg-primary/10 text-primary font-bold">
                {aiStep === 'intent' ? 'Step 1/2' : 'Step 2/2'}
              </Badge>
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-xl py-1.5 text-xs font-semibold transition-all cursor-pointer',
                mode === 'manual'
                  ? 'bg-background text-foreground shadow-2xs border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Code className="size-3.5" />
              <span>Manual Builder</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* VIEW A: AI MODE - STEP 1 (DEFINE INTENT) */}
        {/* ========================================================================= */}
        {mode === 'ai' && aiStep === 'intent' && (
          <div className="flex flex-1 flex-col overflow-hidden min-h-0 pt-3">
            <ScrollArea className="flex-1 min-h-0 pr-3">
              <div className="flex flex-col gap-5 pb-6">
                {/* AI Intent Input Card */}
                <div className="flex flex-col gap-3 rounded-3xl border border-primary/20 bg-primary/5 p-4 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wand2 className="size-4 text-primary" />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        What should this skill check?
                      </span>
                    </div>
                    {/* Model selector */}
                    <div className="flex items-center gap-1.5">
                      {(['anthropic', 'grok'] as ProviderName[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setAiProvider(p)}
                          className={cn(
                            'rounded-lg px-2 py-0.5 text-[11px] font-medium transition-all cursor-pointer',
                            aiProvider === p
                              ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                              : 'bg-background/70 text-muted-foreground hover:text-foreground border border-border/50'
                          )}
                        >
                          {p === 'anthropic' ? 'Claude' : 'Grok'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={5}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Describe your accounting rule in plain English…&#10;&#10;e.g. Audit Stripe payouts against SVB checking account, flag fee deductions differing from standard 2.9% + 30¢, and verify batch deposits arrive within 2 business days."
                    className="w-full rounded-2xl border border-border bg-background p-3 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring resize-none leading-relaxed"
                  />

                  {/* Accounting Starters */}
                  <div className="flex flex-col gap-1.5 pt-1">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Or choose an accounting template:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {AI_PROMPT_SUGGESTIONS.map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => setAiPrompt(item.prompt)}
                          className="rounded-xl border border-border/60 bg-background/70 hover:bg-background hover:border-primary/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                        >
                          <Sparkles className="size-2.5 text-primary" />
                          {item.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Helpful guidance note */}
                <div className="flex items-start gap-2.5 rounded-2xl bg-muted/40 p-3.5 border border-border/50 text-xs text-muted-foreground leading-relaxed">
                  <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    CloseRoom will structure your intent into a standardized domain skill with precise validation criteria, variance thresholds, and prompt injections for your agents.
                  </span>
                </div>
              </div>
            </ScrollArea>

            {/* Step 1 Footer: Single clear action */}
            <div className="pt-4 border-t border-border/70 shrink-0 flex items-center justify-end gap-3">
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
                type="button"
                onClick={handleGenerateWithAI}
                disabled={!aiPrompt.trim() || generateMutation.isPending}
                className="gap-2 cursor-pointer"
              >
                {generateMutation.isPending ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    <span>Analyzing & drafting skill…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    <span>Generate Skill Draft</span>
                    <ArrowRight className="size-4 ml-0.5" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW B: AI MODE - STEP 2 (REVIEW DRAFT) OR MANUAL BUILDER */}
        {/* ========================================================================= */}
        {(mode === 'manual' || (mode === 'ai' && aiStep === 'review')) && (
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden min-h-0 pt-2">
            <ScrollArea className="flex-1 min-h-0 pr-3">
              <div className="flex flex-col gap-5 pb-6">

                {/* AI Step 2 Summary Banner */}
                {mode === 'ai' && (
                  <div className="flex flex-col gap-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 text-xs text-emerald-800 dark:text-emerald-300">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1.5">
                        <Check className="size-4" />
                        Draft Generated with {aiProvider === 'anthropic' ? 'Claude' : 'Grok'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAiStep('intent')}
                        className="text-[11px] underline hover:no-underline font-medium cursor-pointer"
                      >
                        Refine Intent
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1 italic">
                      "{aiPrompt}"
                    </p>
                  </div>
                )}

                {/* Manual Presets (when in Manual Mode) */}
                {mode === 'manual' && (
                  <div className="flex flex-col gap-1.5 rounded-2xl border border-border/60 bg-muted/20 p-3">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Insert quick preset:
                    </span>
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
                          <Sparkles className="size-3 mr-1 text-primary" />
                          {tp.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Parameter Form Fields */}
                <div className="flex flex-col gap-4">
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
                      <Code className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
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

                  {/* Description */}
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="skill-desc" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Description & Accounting Purpose
                    </Label>
                    <Input
                      id="skill-desc"
                      placeholder="Summary of what this rule or skill checks…"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="rounded-xl h-10"
                    />
                  </div>

                  {/* Prompt Injection / Directives */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="prompt-injection" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Layers className="size-3.5 text-primary" />
                        LLM Prompt Directive
                      </Label>
                      <span className="text-[11px] text-muted-foreground">Injected into agent context</span>
                    </div>

                    <textarea
                      id="prompt-injection"
                      rows={6}
                      className="min-h-32 w-full rounded-2xl border border-border bg-background p-3 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring resize-y leading-relaxed font-mono"
                      placeholder="Instructions for the agent: e.g. Flag any variance exceeding $10,000 or 5.0%..."
                      value={promptInjection}
                      onChange={(e) => setPromptInjection(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </ScrollArea>

            {/* Footer */}
            <SheetFooter className="pt-4 border-t border-border/70 shrink-0 gap-2 sm:gap-3">
              {mode === 'ai' ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAiStep('intent')}
                  className="gap-1.5"
                >
                  <ArrowLeft className="size-4" />
                  <span>Refine Prompt</span>
                </Button>
              ) : (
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
              )}

              <Button
                type="submit"
                disabled={!isValid || createMutation.isPending}
                className="gap-1.5"
              >
                {createMutation.isPending ? (
                  'Saving…'
                ) : (
                  <>
                    <Check className="size-4" />
                    <span>Create Rule & Skill</span>
                  </>
                )}
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  )
}


