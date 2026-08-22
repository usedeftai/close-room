import { useState } from "react"
import { useNavigate } from "react-router"
import { LockIcon, MailIcon, ShieldCheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ROUTES } from "@/constants/routes"
import { useLoginMutation } from "@/queries/auth"
import { ApiError } from "@/api/errors"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [apiError, setApiError] = useState<string | null>(null)

  const [forgotEmail, setForgotEmail] = useState("")
  const [forgotSubmitted, setForgotSubmitted] = useState(false)
  const [isForgotSubmitting, setIsForgotSubmitting] = useState(false)

  const loginMutation = useLoginMutation()
  const isPending = loginMutation.isPending

  const canSubmit = email.trim().length > 0 && password.trim().length > 0 && !isPending

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return

    setApiError(null)
    try {
      await loginMutation.mutateAsync({
        email: email.trim(),
        password: password.trim(),
      })
      navigate(ROUTES.dashboard, { replace: true })
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : "Authentication failed. Please verify your credentials and try again."
      )
    }
  }

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!forgotEmail.trim()) return

    setIsForgotSubmitting(true)
    setTimeout(() => {
      setIsForgotSubmitting(false)
      setForgotSubmitted(true)
    }, 600)
  }

  return (
    <form className={cn("flex flex-col gap-6", className)} onSubmit={handleSubmit} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-start gap-1.5 text-left">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Sign in to Close Room</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Enter your work email and credentials to access your financial close workspace.
          </p>
        </div>

        {apiError && <FieldError>{apiError}</FieldError>}

        <Field>
          <FieldLabel htmlFor="email">Work Email</FieldLabel>
          <div className="relative">
            <MailIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isPending}
              required
              autoComplete="email"
              className="pl-10 h-11 rounded-xl"
            />
          </div>
        </Field>

        <Field>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Dialog>
              <DialogTrigger
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
              >
                Forgot password?
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Reset Password</DialogTitle>
                  <DialogDescription>
                    Enter your organization work email to receive password reset instructions, or contact your workspace controller.
                  </DialogDescription>
                </DialogHeader>

                {forgotSubmitted ? (
                  <div className="flex flex-col gap-3 py-2">
                    <p className="text-sm text-foreground">
                      If an active account exists for <span className="font-semibold text-foreground">{forgotEmail}</span>, a secure password reset link has been sent.
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Please check your inbox or spam filter. If your organization enforces SSO, please authenticate through your identity provider.
                    </p>
                    <DialogFooter className="mt-2">
                      <DialogClose
                        render={
                          <Button
                            variant="outline"
                            className="w-full sm:w-auto cursor-pointer"
                            onClick={() => {
                              setForgotSubmitted(false)
                              setForgotEmail("")
                            }}
                          >
                            Done
                          </Button>
                        }
                      />
                    </DialogFooter>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPasswordSubmit} className="flex flex-col gap-4">
                    <Field>
                      <FieldLabel htmlFor="reset-email">Work Email</FieldLabel>
                      <div className="relative">
                        <MailIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          id="reset-email"
                          type="email"
                          placeholder="name@company.com"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          required
                          autoComplete="email"
                          className="pl-10 h-10 rounded-xl"
                        />
                      </div>
                    </Field>
                    <DialogFooter className="gap-2 sm:gap-3">
                      <DialogClose render={<Button variant="outline" type="button">Cancel</Button>} />
                      <Button type="submit" disabled={isForgotSubmitting || !forgotEmail.trim()}>
                        {isForgotSubmitting ? "Sending..." : "Send Reset Link"}
                      </Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </div>
          <div className="relative">
            <LockIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isPending}
              required
              autoComplete="current-password"
              className="pl-10 h-11 rounded-xl"
            />
          </div>
        </Field>

        <Field className="pt-2">
          <Button
            type="submit"
            className="w-full h-11 rounded-xl cursor-pointer text-sm font-semibold shadow-xs"
            disabled={!canSubmit}
          >
            {isPending ? "Signing in..." : "Sign in to Workspace"}
          </Button>
        </Field>

        <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
          <ShieldCheckIcon className="size-4 text-primary shrink-0" />
          <span>Enterprise SAML SSO & role-based accounting governance enabled</span>
        </div>

        <FieldDescription className="text-center text-xs text-muted-foreground mt-2">
          Need access to this close cycle? Contact your workspace controller or administrator.
        </FieldDescription>
      </FieldGroup>
    </form>
  )
}

export default LoginForm
