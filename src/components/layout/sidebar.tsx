'use client'

import {
  Ban,
  BarChart3,
  BookOpen,
  CalendarRange,
  FileSpreadsheet,
  Gavel,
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
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'

const sidebarItems = [
  { href: routes.dashboard, icon: LayoutDashboard, label: 'Dashboard' },
  { href: routes.estudantes, icon: Users, label: 'Estudantes' },
  { href: routes.integralizacao, icon: BarChart3, label: 'Integralização' },
  { href: routes.jubilamentos, icon: Gavel, label: 'Jubilamentos' },
  { href: routes.calendarios, icon: CalendarRange, label: 'Calendários' },
  { href: routes.concluintes, icon: GraduationCap, label: 'Concluintes' },
  { href: routes.cursos, icon: BookOpen, label: 'Cursos' },
  { href: routes.trancamentos, icon: Ban, label: 'Trancamentos' },
  { href: routes.buscaAtiva, icon: Search, label: 'Busca Ativa' },
  { href: routes.importacoes, icon: FileSpreadsheet, label: 'Importações' },
]

interface SidebarProps {
  isOpen: boolean
  onClose?: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'bg-sidebar/95 fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r backdrop-blur-sm transition-transform duration-300',
          'lg:sticky lg:top-0 lg:h-screen',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-center border-b px-6">
          <Image
            alt="SAME Logo"
            className="w-36 object-contain"
            draggable={false}
            height={47}
            priority
            src="/logo-full.png"
            width={140}
          />
        </div>

        {/* Conteúdo */}
        <div className="flex h-full min-h-0 flex-1 flex-col">
          <ScrollArea className="flex h-0 flex-1">
            <div className="p-3">
              <nav className="flex flex-col gap-1">
                {sidebarItems.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

                  return (
                    <Button
                      asChild
                      className={cn(
                        'group relative h-11 w-full justify-start rounded-xl px-3 transition-all',
                        isActive
                          ? 'bg-sidebar-foreground/10 text-sidebar-foreground font-medium'
                          : 'text-sidebar-foreground/65 hover:bg-sidebar-foreground/5 hover:text-sidebar-foreground',
                      )}
                      key={item.href}
                      onClick={onClose}
                      variant="ghost"
                    >
                      <Link className="flex w-full items-center gap-3" href={item.href}>
                        <div
                          className={cn(
                            'bg-primary absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full transition-all',
                            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-40',
                          )}
                        />

                        <item.icon
                          className={cn(
                            'size-4 shrink-0',
                            isActive ? 'text-primary' : 'text-sidebar-foreground/50',
                          )}
                        />

                        <span>{item.label}</span>
                      </Link>
                    </Button>
                  )
                })}
              </nav>
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="shrink-0 border-t p-3">
            <div className="border-sidebar-border bg-sidebar rounded-xl border p-4">
              <div className="mb-2 flex items-center gap-2">
                <div className="bg-primary h-2 w-2 rounded-full" />
                <span className="text-sidebar-foreground text-xs font-semibold uppercase">
                  SAME
                </span>
              </div>

              <p className="text-sidebar-foreground/60 text-[11px] leading-relaxed">
                Sistema de Acompanhamento e Monitoramento Estudantil
              </p>

              <div className="mt-3 border-t pt-2">
                <span className="text-sidebar-foreground/40 text-[10px]">Versão 1.0.0</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
