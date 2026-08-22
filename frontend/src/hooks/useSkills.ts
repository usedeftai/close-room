import { useState, useMemo } from 'react'
import { useSkillsQuery } from '@/queries/skills'
import type { Skill } from '@/api/agents/types'

export function useSkills(initialFilter: 'all' | 'built_in' | 'remote' = 'all') {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'built_in' | 'remote'>(initialFilter)

  const { data: skills, isLoading, isError, error, refetch } = useSkillsQuery(search || undefined)

  const filteredSkills = useMemo(() => {
    if (!skills) return []
    if (filter === 'all') return skills
    return skills.filter((s) => s.source === filter)
  }, [skills, filter])

  return {
    skills: filteredSkills,
    allSkills: skills ?? [],
    search,
    setSearch,
    filter,
    setFilter,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export type { Skill }
