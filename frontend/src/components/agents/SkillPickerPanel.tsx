import { useState } from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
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
    <div className="flex flex-col gap-3">
      {/* Selected chips */}
      {selectedKeys.size > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {skills
            ?.filter((s) => selectedKeys.has(s.skillKey))
            .map((s) => (
              <Badge key={s.skillKey} variant="secondary" className="cursor-pointer" onClick={() => onToggle(s)}>
                {s.skillLabel} ×
              </Badge>
            ))}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder="Search skills…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Skill cards */}
      <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
        {isLoading && <p className="text-sm text-muted-foreground">Loading skills…</p>}
        {skills?.map((skill) => {
          const selected = selectedKeys.has(skill.skillKey)
          return (
            <button
              key={skill.skillKey}
              type="button"
              onClick={() => onToggle(skill)}
              className={cn(
                'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50',
                selected ? 'border-primary bg-primary/5' : 'border-border',
              )}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{skill.skillLabel}</span>
                  <Badge variant={skill.source === 'built_in' ? 'secondary' : 'outline'} className="text-[10px]">
                    {skill.source === 'built_in' ? 'Built-in' : 'Remote'}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                  {skill.skillDescription}
                </p>
              </div>
              {selected && <span className="mt-0.5 text-xs font-medium text-primary">✓</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
