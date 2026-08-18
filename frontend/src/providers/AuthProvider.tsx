import type { ReactNode } from 'react'
import { AuthContext } from '@/hooks/useAuth'
import { useMeQuery } from '@/queries/auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, isError } = useMeQuery()
  const user = isError ? null : (data ?? null)

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}
