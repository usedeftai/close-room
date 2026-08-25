import * as React from "react"
import { Link } from "react-router"
import {
  LayoutDashboardIcon,
  ScaleIcon,
  BotIcon,
  UsersIcon,
  Building2Icon,
  BookOpenIcon,
  PlusCircleIcon,
  LibraryIcon,
} from "lucide-react"

import { NavMain, type NavMainItem } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { ROUTES } from "@/constants/routes"

const navItems: NavMainItem[] = [
  {
    title: "Dashboard",
    url: ROUTES.dashboard,
    icon: <LayoutDashboardIcon />,
  },
  {
    title: "Reconciliation",
    url: ROUTES.reconciliation,
    icon: <ScaleIcon />,
  },
  {
    title: "Agents",
    url: ROUTES.agents,
    icon: <BotIcon />,
    items: [
      {
        title: "Agent Library",
        url: `${ROUTES.agents}?tab=library`,
        icon: <LibraryIcon className="size-3.5" />,
      },
      {
        title: "Rules & Skill Library",
        url: `${ROUTES.agents}?tab=skills`,
        icon: <BookOpenIcon className="size-3.5" />,
      },
      {
        title: "Add Agent",
        url: `${ROUTES.agents}?action=new`,
        icon: <PlusCircleIcon className="size-3.5" />,
      },
    ],
  },
  {
    title: "Team Members",
    url: ROUTES.members,
    icon: <UsersIcon />,
  },
]

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="data-[slot=sidebar-menu-button]:p-2!"
              render={<Link to={ROUTES.dashboard} />}
            >
              <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Building2Icon className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-bold tracking-tight text-base">Close Room</span>
                <span className="truncate text-xs text-muted-foreground">Financial Close OS</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
