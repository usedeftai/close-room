import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { BuildingOfficeIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModeToggle } from '@/components/mode-toggle'
import { ROUTES } from '@/constants/routes'
import { ROLE_LABELS } from '@/constants/roles'
import { useAcceptInviteMutation, useValidateInviteQuery } from '@/queries/auth'
import { ApiError } from '@/api/errors'

export function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const invite = useValidateInviteQuery(token ?? '')
  const acceptMutation = useAcceptInviteMutation()

  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (invite.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center text-muted-foreground">
        Loading invite…
      </div>
    )
  }

  if (invite.isError || !invite.data || invite.data.status !== 'pending') {
    return (
      <div className="relative grid min-h-svh lg:grid-cols-2">
        <div className="absolute top-4 right-4 md:top-8 md:right-8 z-10">
          <ModeToggle />
        </div>
        <div className="hidden lg:flex flex-col gap-6 bg-muted p-10">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BuildingOfficeIcon className="size-5" />
            </div>
            <span className="text-lg font-semibold">CloseRoom</span>
          </div>
        </div>
        <div className="flex items-center justify-center p-6 lg:p-10">
          <div className="w-full max-w-sm space-y-4">
            <h1 className="text-2xl font-semibold tracking-tight">Invite not available</h1>
            <p className="text-sm text-muted-foreground">
              This invite link is invalid, expired, or has already been used.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) return
    setError(null)

    acceptMutation.mutate(
      { token, name, password },
      {
        onSuccess: () => navigate(ROUTES.dashboard, { replace: true }),
        onError: (err) => {
          setError(err instanceof ApiError ? err.message : 'Failed to accept invite')
        },
      },
    )
  }

  if (acceptMutation.isSuccess) {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  return (
    <div className="relative grid min-h-svh lg:grid-cols-2">
      <div className="absolute top-4 right-4 md:top-8 md:right-8 z-10">
        <ModeToggle />
      </div>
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
            <h1 className="text-2xl font-semibold tracking-tight">
              Join {invite.data.orgName}
            </h1>
            <p className="text-sm text-muted-foreground">
              You've been invited as {ROLE_LABELS[invite.data.role]} ({invite.data.email}). Set
              your name and password to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={acceptMutation.isPending}>
              {acceptMutation.isPending ? 'Joining…' : 'Join organization'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
