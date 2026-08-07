'use client'

import {
  Ban,
  BarChart3,
  BookOpen,
  CalendarRange,
  ClipboardList,
  FileSpreadsheet,
  Gavel,
  GraduationCap,
  LayoutDashboard,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'
import { useImportBlockStore } from '@/stores/import-block-store'
import { useSidebarStore } from '@/stores/sidebar-store'

interface SidebarItem {
  href: string
  icon: React.ComponentType<{ className?: string }>
  label: string
}

interface SidebarSection {
  items: SidebarItem[]
  title: string
}

const sidebarSections: SidebarSection[] = [
  {
    items: [
      { href: routes.dashboard, icon: LayoutDashboard, label: 'Dashboard' },
      { href: routes.estudantes, icon: Users, label: 'Estudantes' },
      { href: routes.frequencias, icon: ClipboardList, label: 'Frequências' },
      { href: routes.tempoIntegralizacao, icon: BarChart3, label: 'Tempo Integralização' },
      { href: routes.riscoDePrazo, icon: Gavel, label: 'Risco de Prazo' },
      { href: routes.concluintes, icon: GraduationCap, label: 'Concluintes' },
      { href: routes.trancamentos, icon: Ban, label: 'Trancamentos' },
    ],
    title: 'Navegação',
  },
  {
    items: [
      { href: routes.cursos, icon: BookOpen, label: 'Cursos' },
      { href: routes.calendarios, icon: CalendarRange, label: 'Calendários' },
      { href: routes.importacoes, icon: FileSpreadsheet, label: 'Importações' },
      { href: routes.manutencao, icon: ShieldAlert, label: 'Manutenção' },
    ],
    title: 'Configurações',
  },
]

interface SidebarProps {
  isOpen: boolean
  onClose?: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()
  const [searchQuery, setSearchQuery] = useState('')
  const isImporting = useImportBlockStore((state) => state.isImporting)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const isMac = useMemo(
    () => typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac'),
    [],
  )

  // Desktop collapse: stays closed as an icon rail; expand only via toggle/Ctrl+K/search
  const isCollapsed = useSidebarStore((state) => state.isCollapsed)
  const isRail = isCollapsed

  useEffect(() => {
    function handleKeyUp(e: KeyboardEvent) {
      // Toggle the desktop collapse with Ctrl/Cmd+B
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        useSidebarStore.getState().toggleCollapsed()
        return
      }

      // Focus the search input with Ctrl/Cmd+K (expanding the sidebar first if needed)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        useSidebarStore.getState().setCollapsed(false)
        requestAnimationFrame(() => searchInputRef.current?.focus())
      }
    }

    document.addEventListener('keyup', handleKeyUp)
    return () => document.removeEventListener('keyup', handleKeyUp)
  }, [])

  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return sidebarSections

    const query = searchQuery.toLowerCase()

    return sidebarSections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            item.label.toLowerCase().includes(query) || item.href.toLowerCase().includes(query),
        ),
      }))
      .filter((section) => section.items.length > 0)
  }, [searchQuery])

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
          'bg-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r backdrop-blur-sm transition-[width,transform] duration-300',
          'lg:sticky lg:top-0 lg:h-screen',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isRail ? 'lg:w-16' : 'lg:w-64',
        )}
        id="app-sidebar"
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-center border-b px-6">
          <Image
            alt="SAME Logo"
            className={cn('w-36 object-contain', isRail && 'lg:hidden')}
            draggable={false}
            height={47}
            priority
            src="/logo-full.png"
            width={140}
          />
          <div
            className={cn(
              'bg-primary text-primary-foreground hidden size-9 shrink-0 items-center justify-center rounded-lg font-bold',
              isRail ? 'lg:flex' : 'lg:hidden',
            )}
          >
            S
          </div>
        </div>

        {/* Conteúdo */}
        <div className="flex h-full min-h-0 flex-1 flex-col">
          {/* Barra de pesquisa */}
          <div className={cn('shrink-0 border-b px-3 py-3', isRail && 'lg:hidden')}>
            <div className="relative">
              <Search className="text-sidebar-foreground/40 pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="bg-sidebar-foreground/5 border-sidebar-foreground/10 placeholder:text-sidebar-foreground/40 focus-visible:ring-sidebar-foreground/20 h-9 rounded-xl pr-14 pl-9 text-sm"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar links…"
                ref={searchInputRef}
                value={searchQuery}
              />
              <KbdGroup className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 sm:flex">
                {isMac ? (
                  <>
                    <Kbd className="text-sidebar-foreground/30 bg-transparent text-[10px] leading-none">
                      ⌘
                    </Kbd>
                    <Kbd className="text-sidebar-foreground/30 bg-transparent text-[10px] leading-none">
                      K
                    </Kbd>
                  </>
                ) : (
                  <Kbd className="text-sidebar-foreground/30 bg-transparent text-[10px] leading-none">
                    Ctrl+K
                  </Kbd>
                )}
              </KbdGroup>
            </div>
          </div>

          {/* Botão de busca (modo colapsado) */}
          <div
            className={cn(
              'hidden shrink-0 items-center justify-center border-b py-2.5',
              isRail ? 'lg:flex' : 'lg:hidden',
            )}
          >
            <Button
              aria-label="Buscar links"
              className="hover:bg-sidebar-foreground/5 text-sidebar-foreground/50"
              onClick={() => {
                useSidebarStore.getState().setCollapsed(false)
                requestAnimationFrame(() => searchInputRef.current?.focus())
              }}
              size="icon"
              title="Buscar links"
              variant="ghost"
            >
              <Search className="size-4" />
            </Button>
          </div>

          <ScrollArea className="flex h-0 flex-1">
            <div className="p-3">
              {filteredSections.length === 0 ? (
                <p className="text-sidebar-foreground/40 px-3 py-8 text-center text-sm">
                  Nenhum link encontrado para &ldquo;{searchQuery}&rdquo;
                </p>
              ) : (
                filteredSections.map((section) => (
                  <div className="mb-6 last:mb-0" key={section.title}>
                    {/* Cabeçalho da seção */}
                    <div className={cn('mb-1 px-3 py-1.5', isRail && 'lg:hidden')}>
                      <span className="text-sidebar-foreground/40 text-[11px] font-semibold tracking-wider uppercase">
                        {section.title}
                      </span>
                    </div>

                    <nav className="flex flex-col gap-0.5">
                      <AnimatePresence initial={false}>
                        {section.items.map((item) => {
                          const isActive =
                            pathname === item.href || pathname.startsWith(item.href + '/')

                          const navButton = (
                            <Button
                              asChild
                              className={cn(
                                'group relative h-auto min-h-10 w-full justify-start rounded-xl px-3 py-2 transition-all duration-200',
                                isRail && 'lg:justify-center',
                                isActive
                                  ? 'bg-sidebar-foreground/10 text-sidebar-foreground font-medium'
                                  : 'text-sidebar-foreground/65 hover:bg-sidebar-foreground/5 hover:text-sidebar-foreground',
                                isImporting && 'pointer-events-none opacity-40',
                              )}
                              onClick={(e) => {
                                if (isImporting) {
                                  e.preventDefault()
                                  return
                                }
                                onClose?.()
                              }}
                              variant="ghost"
                            >
                              <Link
                                aria-label={item.label}
                                className={cn(
                                  'flex w-full items-center gap-3',
                                  isRail && 'lg:gap-0',
                                )}
                                href={isImporting ? '#' : item.href}
                                onClick={(e) => {
                                  if (isImporting) e.preventDefault()
                                }}
                              >
                                <div
                                  className={cn(
                                    'bg-primary absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full transition-all duration-200',
                                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-40',
                                  )}
                                />

                                <item.icon
                                  className={cn(
                                    'size-4 shrink-0 transition-all duration-200',
                                    isActive ? 'text-primary' : 'text-sidebar-foreground/50',
                                  )}
                                />

                                <span
                                  className={cn(
                                    'flex-1 leading-5 wrap-break-word whitespace-normal transition-all duration-200',
                                    isRail && 'lg:hidden',
                                  )}
                                >
                                  {item.label}
                                </span>
                              </Link>
                            </Button>
                          )

                          return (
                            <motion.div
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              initial={{ opacity: 0 }}
                              key={item.href}
                              transition={{ opacity: { duration: 0.15 } }}
                            >
                              <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                                  {isRail && (
                                    <TooltipContent className="text-xs" side="right">
                                      {item.label}
                                    </TooltipContent>
                                  )}
                                </Tooltip>
                              </TooltipProvider>
                            </motion.div>
                          )
                        })}
                      </AnimatePresence>
                    </nav>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>

          {/* Footer */}
          <div className="shrink-0 border-t p-3">
            <div
              className={cn(
                'border-sidebar-border bg-sidebar rounded-xl border p-4',
                isRail && 'lg:hidden',
              )}
            >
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

            {/* Versão compacta (modo colapsado) */}
            <div
              className={cn(
                'hidden items-center justify-center rounded-xl py-3',
                isRail ? 'lg:flex' : 'lg:hidden',
              )}
            >
              <div className="bg-primary h-2 w-2 rounded-full" />
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
