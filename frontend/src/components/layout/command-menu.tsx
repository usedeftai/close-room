import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useTheme } from 'next-themes'
import {
  SearchIcon,
  LayoutDashboardIcon,
  BotIcon,
  BookOpenIcon,
  UsersIcon,
  PlusCircleIcon,
  MoonIcon,
  SunIcon,
  LaptopIcon,
  ArrowRightIcon,
  SparklesIcon,
} from 'lucide-react'
import { ScalesIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

interface CommandItem {
  id: string
  label: string
  category: 'Navigation' | 'Actions' | 'Theme'
  icon: React.ComponentType<{ className?: string }>
  shortcut?: string
  badge?: string
  action: () => void
}

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const navigate = useNavigate()
  const { setTheme } = useTheme()

  // Keyboard shortcut listener: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const items: CommandItem[] = useMemo(
    () => [
      // Navigation
      {
        id: 'nav-dashboard',
        label: 'Dashboard Overview',
        category: 'Navigation',
        icon: LayoutDashboardIcon,
        action: () => {
          navigate(ROUTES.dashboard)
          setOpen(false)
        },
      },
      {
        id: 'nav-recon',
        label: 'Reconciliation Board',
        category: 'Navigation',
        icon: ScalesIcon as React.ComponentType<{ className?: string }>,
        action: () => {
          navigate(ROUTES.reconciliation)
          setOpen(false)
        },
      },
      {
        id: 'nav-agents-library',
        label: 'Agent Library',
        category: 'Navigation',
        icon: BotIcon,
        action: () => {
          navigate(`${ROUTES.agents}?tab=library`)
          setOpen(false)
        },
      },
      {
        id: 'nav-skills-library',
        label: 'Rules & Skill Library',
        category: 'Navigation',
        icon: BookOpenIcon,
        action: () => {
          navigate(`${ROUTES.agents}?tab=skills`)
          setOpen(false)
        },
      },
      {
        id: 'nav-members',
        label: 'Team Members',
        category: 'Navigation',
        icon: UsersIcon,
        action: () => {
          navigate(ROUTES.members)
          setOpen(false)
        },
      },

      // Actions
      {
        id: 'action-new-agent',
        label: 'Create New Agent',
        category: 'Actions',
        icon: PlusCircleIcon,
        badge: 'Wizard',
        action: () => {
          navigate(`${ROUTES.agents}?action=new`)
          setOpen(false)
        },
      },
      {
        id: 'action-skills-browse',
        label: 'Explore Accounting Rules & Injections',
        category: 'Actions',
        icon: SparklesIcon,
        action: () => {
          navigate(`${ROUTES.agents}?tab=skills`)
          setOpen(false)
        },
      },

      // Theme
      {
        id: 'theme-light',
        label: 'Switch to Light Theme',
        category: 'Theme',
        icon: SunIcon,
        action: () => {
          setTheme('light')
          setOpen(false)
        },
      },
      {
        id: 'theme-dark',
        label: 'Switch to Dark Theme',
        category: 'Theme',
        icon: MoonIcon,
        action: () => {
          setTheme('dark')
          setOpen(false)
        },
      },
      {
        id: 'theme-system',
        label: 'Use System Theme',
        category: 'Theme',
        icon: LaptopIcon,
        action: () => {
          setTheme('system')
          setOpen(false)
        },
      },
    ],
    [navigate, setTheme]
  )

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items
    const q = query.toLowerCase().trim()
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    )
  }, [items, query])

  // Arrow key navigation inside menu
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filteredItems.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      filteredItems[selectedIndex]?.action()
    }
  }

  // Group by category
  const categories = useMemo(() => {
    const map = new Map<string, CommandItem[]>()
    for (const item of filteredItems) {
      const list = map.get(item.category) ?? []
      list.push(item)
      map.set(item.category, list)
    }
    return Array.from(map.entries())
  }, [filteredItems])

  let currentIndexTracker = 0

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="relative h-9 w-9 p-0 md:h-9 md:w-56 md:justify-start md:px-3 md:py-2 text-xs text-muted-foreground rounded-xl bg-muted/30 hover:bg-muted/60 border-border/60 shadow-2xs cursor-pointer"
      >
        <SearchIcon className="size-3.5 md:mr-2 shrink-0" />
        <span className="hidden md:inline-flex truncate">Search Close Room…</span>
        <kbd className="pointer-events-none absolute right-1.5 top-2 hidden h-5 select-none items-center gap-1 rounded-md border bg-background px-1.5 font-mono text-[10px] font-medium opacity-80 md:flex">
          ⌘K
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl p-0 overflow-hidden gap-0 rounded-3xl border shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Command Palette</DialogTitle>
          </DialogHeader>

          {/* Search Header Input */}
          <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
            <SearchIcon className="size-4 text-muted-foreground shrink-0" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setSelectedIndex(0)
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type a command or search…"
              className="h-9 border-0 bg-transparent px-0 text-sm placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
              autoFocus
            />
            {query && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setQuery('')
                  setSelectedIndex(0)
                }}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </Button>
            )}
          </div>

          {/* Results List */}
          <ScrollArea className="max-h-80 p-2">
            {filteredItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No matching results found for "{query}".
              </div>
            ) : (
              <div className="flex flex-col gap-3 p-1">
                {categories.map(([categoryName, groupItems]) => (
                  <div key={categoryName} className="flex flex-col gap-1">
                    <span className="px-3 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {categoryName}
                    </span>
                    {groupItems.map((item) => {
                      const itemIndex = currentIndexTracker++
                      const isSelected = itemIndex === selectedIndex
                      const Icon = item.icon

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.action}
                          onMouseEnter={() => setSelectedIndex(itemIndex)}
                          className={cn(
                            'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-left transition-colors cursor-pointer',
                            isSelected
                              ? 'bg-primary/10 text-primary font-medium'
                              : 'text-foreground hover:bg-muted/50'
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <Icon className={cn('size-4', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                            <span>{item.label}</span>
                            {item.badge && (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                                {item.badge}
                              </Badge>
                            )}
                          </div>
                          <ArrowRightIcon
                            className={cn(
                              'size-3.5 transition-transform',
                              isSelected ? 'text-primary translate-x-0.5' : 'text-muted-foreground/40'
                            )}
                          />
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Footer Shortcuts */}
          <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="rounded border bg-background px-1 py-0.5 font-mono text-[10px]">↑</kbd>{' '}
                <kbd className="rounded border bg-background px-1 py-0.5 font-mono text-[10px]">↓</kbd> Navigate
              </span>
              <span>
                <kbd className="rounded border bg-background px-1 py-0.5 font-mono text-[10px]">↵</kbd> Select
              </span>
            </div>
            <span>
              <kbd className="rounded border bg-background px-1 py-0.5 font-mono text-[10px]">ESC</kbd> Close
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
