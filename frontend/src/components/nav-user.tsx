import { useNavigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import { useLogoutMutation } from "@/queries/auth"
import { ROUTES } from "@/constants/routes"
import { ROLE_LABELS } from "@/constants/roles"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ChevronsUpDownIcon, CircleUserRoundIcon, LogOutIcon, ShieldCheckIcon } from "lucide-react"

export function NavUser({
  user: userProp,
}: {
  user?: {
    name: string
    email: string
    avatar?: string
  }
} = {}) {
  const { user: authUser } = useAuth()
  const navigate = useNavigate()
  const logoutMutation = useLogoutMutation()
  const { isMobile } = useSidebar()

  const user = authUser || userProp

  if (!user) return null

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => navigate(ROUTES.login, { replace: true }),
    })
  }

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "CR"

  const userRole = "role" in user && user.role ? ROLE_LABELS[user.role] : null

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />
            }
          >
            <Avatar className="size-8 rounded-xl">
              <AvatarFallback className="rounded-xl bg-primary/10 text-primary font-semibold text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
            <ChevronsUpDownIcon className="ml-auto size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-2xl p-1.5 shadow-xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
                  <Avatar className="size-9 rounded-xl">
                    <AvatarFallback className="rounded-xl bg-primary/10 text-primary font-semibold text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                    {userRole && (
                      <span className="truncate text-[10px] font-medium text-primary mt-0.5">
                        {userRole}
                      </span>
                    )}
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="rounded-xl cursor-pointer"
                onClick={() => navigate(ROUTES.dashboard)}
              >
                <CircleUserRoundIcon className="size-4" />
                <span>Dashboard</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="rounded-xl cursor-pointer"
                onClick={() => navigate(ROUTES.members)}
              >
                <ShieldCheckIcon className="size-4" />
                <span>Team Members</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="rounded-xl cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive dark:focus:bg-destructive/20"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
            >
              <LogOutIcon className="size-4" />
              <span>{logoutMutation.isPending ? "Logging out…" : "Log out"}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
