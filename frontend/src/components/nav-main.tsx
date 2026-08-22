import { Link, useLocation } from "react-router"
import { ChevronRightIcon } from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

export interface NavMainSubItem {
  title: string
  url: string
  icon?: React.ReactNode
  onClick?: () => void
}

export interface NavMainItem {
  title: string
  url: string
  icon?: React.ReactNode
  isActive?: boolean
  items?: NavMainSubItem[]
}

export function NavMain({
  items,
}: {
  items: NavMainItem[]
}) {
  const location = useLocation()

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          {items.map((item) => {
            const hasSubItems = item.items && item.items.length > 0
            const isCurrentMainActive =
              location.pathname === item.url ||
              (hasSubItems &&
                item.items?.some((sub) => location.pathname === sub.url.split("?")[0]))

            if (hasSubItems) {
              return (
                <Collapsible
                  key={item.title}
                  defaultOpen={isCurrentMainActive}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger
                      render={
                        <SidebarMenuButton
                          tooltip={item.title}
                          isActive={isCurrentMainActive}
                          className="cursor-pointer font-medium"
                        />
                      }
                    >
                      {item.icon}
                      <span>{item.title}</span>
                      <ChevronRightIcon className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 group-data-[open]/collapsible:rotate-90" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub className="my-1 gap-1">
                        {item.items?.map((subItem) => {
                          const currentFullUrl = location.pathname + location.search
                          const isSubActive = subItem.url.includes("?")
                            ? currentFullUrl === subItem.url
                            : location.pathname === subItem.url &&
                              (!location.search || location.search === "?tab=library")

                          return (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                isActive={isSubActive}
                                className="h-8 rounded-lg cursor-pointer text-xs"
                                render={
                                  <Link
                                    to={subItem.url}
                                    onClick={subItem.onClick}
                                  />
                                }
                              >
                                {subItem.icon}
                                <span>{subItem.title}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )
            }

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={location.pathname === item.url}
                  render={<Link to={item.url} />}
                >
                  {item.icon}
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
