import { LayoutGrid, Users, ListFilter, Bot } from 'lucide-react'
import type { ReactNode } from 'react'
import { ROUTES } from './routes'

export interface NavItem {
  title: string
  /** null means the item is disabled ("coming soon") and has no route yet. */
  path: string | null
  icon: ReactNode
}

export const NAV_ITEMS: NavItem[] = [
  { title: 'Dashboard', path: ROUTES.dashboard, icon: <LayoutGrid className="size-4" /> },
  { title: 'Members', path: ROUTES.members, icon: <Users className="size-4" /> },
  { title: 'Reconciliation', path: ROUTES.reconciliation, icon: <ListFilter className="size-4" /> },
  { title: 'Agents', path: ROUTES.agents, icon: <Bot className="size-4" /> },
]
