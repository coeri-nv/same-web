'use client'

import {
  BarChart3,
  BookOpen,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Search,
  Users,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

const sidebarItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/estudantes', icon: Users, label: 'Estudantes' },
  { href: '/integralizacao', icon: BarChart3, label: 'Integralização' },
  { href: '/concluintes', icon: GraduationCap, label: 'Concluintes' },
  { href: '/cursos', icon: BookOpen, label: 'Cursos' },
  { href: '/busca-ativa', icon: Search, label: 'Busca Ativa' },
  { href: '/importacoes', icon: FileSpreadsheet, label: 'Importações' },
]

interface SidebarProps {
  isOpen: boolean
  onClose?: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}

      {/* Sidebar */}
      <aside
        className={cn(
          'bg-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r transition-transform duration-300 lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="relative flex h-14 items-center justify-center gap-2 border-b px-6">
          <Image
            alt="SAME Logo"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4DwQACfsD/QcAxN8AAAAASUVORK5CYII="
            className="w-36 object-contain"
            draggable={false}
            height={47}
            placeholder="blur"
            priority
            sizes="(max-width: 640px) 100vw, 640px"
            src="/logo-full.png"
            width={140}
          />
        </div>

        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="flex flex-col gap-1">
            {sidebarItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Button
                  asChild
                  className={cn(
                    'w-full justify-start gap-3 px-3 font-normal',
                    isActive
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  )}
                  key={item.href}
                  onClick={onClose}
                  variant="ghost"
                >
                  <Link href={item.href}>
                    <item.icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </Button>
              )
            })}
          </nav>

          <Separator className="my-4" />

          <div className="bg-sidebar-accent/25 rounded-lg p-3">
            <p className="text-sidebar-foreground/80 text-[11px] font-medium">Sistema SAME</p>
            <p className="text-sidebar-foreground/60 text-[10px] leading-relaxed">
              Sistema de Acompanhamento e Monitoramento Estudantil
            </p>
            <p className="text-sidebar-foreground/40 mt-1 text-[10px]">v1.0.0</p>
          </div>
        </ScrollArea>
      </aside>
    </>
  )
}
