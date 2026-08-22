import { useState } from 'react'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NewSkillSheet } from '@/components/agents/NewSkillSheet'
import { cn } from '@/lib/utils'
import type { Skill } from '@/api/agents/types'
import { useSkillsQuery } from '@/queries/skills'

interface SkillPickerPanelProps {
  selectedKeys: Set<string>
  onToggle: (skill: Skill) => void
}

export function SkillPickerPanel({ selectedKeys, onToggle }: SkillPickerPanelProps) {
  const [search, setSearch] = useState('')
  const { data: skills, isLoading } = useSkillsQuery(search || undefined)

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Selected chips */}
      {selectedKeys.size > 0 && (
        <div className="flex flex-wrap gap-1.5 shrink-0">
          {skills
            ?.filter((s) => selectedKeys.has(s.skillKey))
            .map((s) => (
              <Badge
                key={s.skillKey}
                variant="secondary"
                className="cursor-pointer text-xs"
                onClick={() => onToggle(s)}
              >
                {s.skillLabel} ×
              </Badge>
            ))}
        </div>
      )}

      {/* Search and New Skill Button */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 h-10 rounded-xl"
            placeholder="Search skills…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NewSkillSheet
          trigger={
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-xl cursor-pointer"
              title="Create Custom Rule & Skill"
            >
              <PlusIcon className="size-4" />
              <span className="sr-only">Create Custom Rule & Skill</span>
            </Button>
          }
          onCreated={(newSkill) => {
            onToggle(newSkill)
          }}
        />
      </div>

      {/* Skill cards with ScrollArea */}
      <ScrollArea className="flex-1 min-h-0 pr-2">
        <div className="flex flex-col gap-2 pb-2">
          {isLoading && <p className="text-sm text-muted-foreground py-2">Loading skills…</p>}
          {skills?.map((skill) => {
            const selected = selectedKeys.has(skill.skillKey)
            return (
              <button
                key={skill.skillKey}
                type="button"
                onClick={() => onToggle(skill)}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border p-3 text-left transition-colors hover:bg-muted/50 cursor-pointer shadow-2xs',
                  selected ? 'border-primary bg-primary/5 text-foreground' : 'border-border',
                )}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{skill.skillLabel}</span>
                    <Badge
                      variant={skill.source === 'built_in' ? 'secondary' : 'outline'}
                      className="text-[10px]"
                    >
                      {skill.source === 'built_in' ? 'Built-in' : 'Remote'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {skill.skillDescription}
                  </p>
                </div>
                {selected && <span className="mt-0.5 text-xs font-bold text-primary">✓</span>}
              </button>
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
