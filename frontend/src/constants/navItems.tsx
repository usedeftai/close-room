import { ListIcon, RobotIcon, SquaresFourIcon, UsersIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { ROUTES } from './routes'

export interface NavItem {
  title: string
  /** null means the item is disabled ("coming soon") and has no route yet. */
  path: string | null
  icon: ReactNode
}

export const NAV_ITEMS: NavItem[] = [
  { title: 'Dashboard', path: ROUTES.dashboard, icon: <SquaresFourIcon /> },
  { title: 'Members', path: ROUTES.members, icon: <UsersIcon /> },
  { title: 'Reconciliation', path: ROUTES.reconciliation, icon: <ListIcon /> },
  { title: 'Agents', path: ROUTES.agents, icon: <RobotIcon /> },
]
