import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { BuildingOfficeIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { useLoginMutation } from '@/queries/auth'
import { ApiError } from '@/api/errors'

export function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const loginMutation = useLoginMutation()

  if (!isLoading && isAuthenticated) {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: () => navigate(ROUTES.dashboard, { replace: true }),
        onError: (err) => {
          setError(err instanceof ApiError ? err.message : 'Login failed')
        },
      },
    )
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col gap-6 bg-muted p-10 text-foreground">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BuildingOfficeIcon className="size-5" />
          </div>
          <span className="text-lg font-semibold">CloseRoom</span>
        </div>
        <div className="mt-auto">
          <blockquote className="space-y-2">
            <p className="text-base leading-relaxed">
              "CloseRoom brings our entire financial close process into one place — from account
              reconciliation to sign-off. It's the only tool our team actually wants to use."
            </p>
            <footer className="text-sm text-muted-foreground">— Controller, Series B SaaS</footer>
          </blockquote>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-sm space-y-6">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BuildingOfficeIcon className="size-4" />
            </div>
            <span className="font-semibold">CloseRoom</span>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">
              Enter your organization credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@company.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
