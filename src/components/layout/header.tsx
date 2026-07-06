'use client'

import { AlertTriangle, LogOut, Menu } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { ModeToggle } from '@/components/mode-toggle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useSystemStore } from '@/stores/system-store'

interface HeaderProps {
  onMenuClick: () => void
}

const hasUser = false

export function Header({ onMenuClick }: HeaderProps) {
  const router = useRouter()
  const isSystemUnavailable = useSystemStore((state) => state.isSystemUnavailable)

  function handleLogout() {
    router.push('/login')
  }

  return (
    <header className="bg-background/95 supports-backdrop-filter:bg-background/60 sticky top-0 z-30 flex h-14 items-center gap-4 border-b px-4 backdrop-blur lg:px-6">
      {/* Mobile menu button */}
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button className="lg:hidden" onClick={onMenuClick} size="icon" variant="ghost">
              <Menu className="size-5" />
              <span className="sr-only">Abrir menu</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="bottom">
            Abrir menu de navegação
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* System info */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-center gap-2">
          <h1 className="text-sm font-semibold lg:text-base">SAME</h1>
          <Badge className="hidden text-[10px] font-normal sm:inline-flex" variant="secondary">
            CEREL
          </Badge>
          {isSystemUnavailable && (
            <Badge
              className="flex items-center gap-1 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              variant="secondary"
            >
              <AlertTriangle className="size-3" />
              Sistema Indisponível
            </Badge>
          )}
        </div>
        <p className="text-muted-foreground text-[11px] leading-tight">IFMS Campus Naviraí</p>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <ModeToggle />

        {hasUser && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="flex cursor-pointer items-center gap-2 p-0 pl-2 outline-none"
                variant="ghost"
              >
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
                    AD
                  </AvatarFallback>
                </Avatar>
                <div className="hidden flex-col text-left md:flex">
                  <span className="text-xs font-medium">Ana Dias</span>
                  <span className="text-muted-foreground text-[10px]">CEREL</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium">Ana Dias</p>
                <p className="text-muted-foreground text-xs">ana.dias@ifms.edu.br</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} variant="destructive">
                <LogOut className="size-4" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  )
}
