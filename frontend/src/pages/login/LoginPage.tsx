import { Navigate } from "react-router"
import { BuildingOfficeIcon } from "@phosphor-icons/react"
import { SparklesIcon, ShieldCheckIcon, CheckCircle2Icon } from "lucide-react"

import { LoginForm } from "@/components/login-form"
import { ModeToggle } from "@/components/mode-toggle"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/hooks/useAuth"
import { ROUTES } from "@/constants/routes"

export function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth()

  if (!isLoading && isAuthenticated) {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2 bg-background">
      {/* Left Column: Form area with increased width */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
              <BuildingOfficeIcon className="size-5" weight="duotone" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-foreground">Close Room</span>
              <Badge variant="outline" className="text-[10px] font-mono uppercase tracking-wider py-0 px-1.5">
                Financial Close
              </Badge>
            </div>
          </div>
          <ModeToggle />
        </div>

        {/* Form Container: wider max-w-md with breathing room */}
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm sm:max-w-md">
            <LoginForm />
          </div>
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-4 border-t border-border/50">
          <span>Close Room Inc. &copy; {new Date().getFullYear()}</span>
          <span className="font-mono text-[11px]">v1.4.2 Enterprise</span>
        </div>
      </div>

      {/* Right Column: B2B Enterprise Showcase & Illustration */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 bg-muted/40 border-l border-border/60 overflow-hidden">
        {/* Background Graphic */}
        <img
          src="/placeholder.svg"
          alt="Close Room Financial Close Platform"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.25] dark:grayscale-[0.2] opacity-70"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/40 to-transparent pointer-events-none" />

        {/* Top Badges */}
        <div className="relative z-10 flex items-center gap-2">
          <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs shadow-2xs backdrop-blur-md bg-card/80">
            <SparklesIcon className="size-3.5 text-primary" />
            Autonomous Variance Detection
          </Badge>
          <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs backdrop-blur-md bg-card/60">
            <ShieldCheckIcon className="size-3.5 text-primary" />
            SOC 2 Type II Certified
          </Badge>
        </div>

        {/* Bottom Feature Testimonial / B2B Value Proposition */}
        <div className="relative z-10 flex flex-col gap-4 rounded-3xl border border-border/80 bg-card/85 p-6 backdrop-blur-md shadow-lg">
          <div className="flex items-center gap-2 text-primary font-medium text-xs uppercase tracking-wider">
            <CheckCircle2Icon className="size-4" />
            Continuous Close Intelligence
          </div>
          <p className="text-base text-foreground font-semibold leading-snug">
            &ldquo;Close Room reduced our monthly GL variance review cycles from 5 days to under 4 hours with audit-ready workpapers.&rdquo;
          </p>
          <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
            <div>
              <span className="font-semibold text-foreground">Global FinTech Enterprise</span>
              <span className="mx-1.5">&bull;</span>
              <span>50+ Entities Reconciled</span>
            </div>
            <span className="font-mono text-[11px] text-primary">99.8% Auto-Match</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
