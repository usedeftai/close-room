import { Navigate, Route, Routes } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { AcceptInvitePage } from '@/pages/accept-invite/AcceptInvitePage'
import { AgentsPage } from '@/pages/agents/AgentsPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { LoginPage } from '@/pages/login/LoginPage'
import { MembersPage } from '@/pages/members/MembersPage'
import { ReconciliationPage } from '@/pages/reconciliation/ReconciliationPage'
import { ReconciliationSessionPage } from '@/pages/reconciliation/ReconciliationSessionPage'
import { ProtectedRoute } from './ProtectedRoute'

export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.login} element={<LoginPage />} />
      <Route path={ROUTES.acceptInvite} element={<AcceptInvitePage />} />
      <Route
        path={ROUTES.dashboard}
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.members}
        element={
          <ProtectedRoute>
            <MembersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.reconciliation}
        element={
          <ProtectedRoute>
            <ReconciliationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.reconciliationSession}
        element={
          <ProtectedRoute>
            <ReconciliationSessionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.agents}
        element={
          <ProtectedRoute>
            <AgentsPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={ROUTES.dashboard} replace />} />
    </Routes>
  )
}
