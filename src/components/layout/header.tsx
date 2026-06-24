'use client'

import { Bell, Menu } from 'lucide-react'

import { ModeToggle } from '@/components/mode-toggle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="bg-background/95 supports-backdrop-filter:bg-background/60 sticky top-0 z-30 flex h-14 items-center gap-4 border-b px-4 backdrop-blur lg:px-6">
      {/* Mobile menu button */}
      <Button className="lg:hidden" onClick={onMenuClick} size="icon" variant="ghost">
        <Menu className="h-5 w-5" />
        <span className="sr-only">Toggle menu</span>
      </Button>

      {/* System info */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-center gap-2">
          <h1 className="text-sm font-semibold lg:text-base">SAME</h1>
          <Badge className="hidden text-[10px] font-normal sm:inline-flex" variant="secondary">
            CEREL
          </Badge>
        </div>
        <p className="text-muted-foreground text-[11px] leading-tight">IFMS Campus Naviraí</p>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <Button className="relative" size="icon" variant="ghost">
          <Bell className="h-4 w-4" />
          <span className="bg-destructive text-destructive-foreground absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-medium">
            3
          </span>
          <span className="sr-only">Notifications</span>
        </Button>

        <ModeToggle />

        <div className="flex items-center gap-2 pl-2">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
              AD
            </AvatarFallback>
          </Avatar>
          <div className="hidden flex-col md:flex">
            <span className="text-xs font-medium">Ana Dias</span>
            <span className="text-muted-foreground text-[10px]">CEREL</span>
          </div>
        </div>
      </div>
    </header>
  )
}
