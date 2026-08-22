import { ChevronDownIcon, FileTextIcon, MapPinIcon, CheckCircle2Icon, ExternalLinkIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function VersionDropdown() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-semibold px-2.5 py-1 rounded-full border border-border/60 bg-muted/40 hover:bg-muted/80 transition-colors flex items-center gap-1.5 max-sm:hidden"
        />
      }>
        <span className="flex size-1.5 rounded-full bg-emerald-500" />
        <span>v1.0.0</span>
        <ChevronDownIcon className="size-3 text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-56 rounded-2xl p-1 shadow-2xl">
        <DropdownMenuLabel className="flex items-center justify-between text-xs text-muted-foreground font-medium">
          <span>Close Room Platform</span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
            Stable
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => window.open('https://github.com', '_blank', 'noopener,noreferrer')}
          >
            <FileTextIcon className="size-4 mr-1 text-primary" />
            <span>Changelog & Notes</span>
            <ExternalLinkIcon className="size-3 ml-auto text-muted-foreground" />
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => window.open('https://github.com', '_blank', 'noopener,noreferrer')}
          >
            <MapPinIcon className="size-4 mr-1 text-primary" />
            <span>Product Roadmap</span>
            <ExternalLinkIcon className="size-3 ml-auto text-muted-foreground" />
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled className="text-xs text-muted-foreground opacity-80">
          <CheckCircle2Icon className="size-4 mr-1 text-emerald-500" />
          <span>All services operational</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
