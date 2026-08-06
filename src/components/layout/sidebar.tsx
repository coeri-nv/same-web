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
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'
import { useImportBlockStore } from '@/stores/import-block-store'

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
    items: [{ href: routes.dashboard, icon: LayoutDashboard, label: 'Dashboard' }],
    title: 'Navegação',
  },
  {
    items: [
      { href: routes.estudantes, icon: Users, label: 'Estudantes' },
      { href: routes.frequencias, icon: ClipboardList, label: 'Frequências' },
      { href: routes.tempoIntegralizacao, icon: BarChart3, label: 'Tempo Integralização' },
      { href: routes.riscoDePrazo, icon: Gavel, label: 'Risco de Prazo' },
      { href: routes.concluintes, icon: GraduationCap, label: 'Concluintes' },
      { href: routes.trancamentos, icon: Ban, label: 'Trancamentos' },
    ],
    title: 'Matrícula',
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

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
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
          'bg-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r backdrop-blur-sm transition-transform duration-300',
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
          {/* Barra de pesquisa */}
          <div className="shrink-0 border-b px-3 py-3">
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
                    <div className="mb-1 px-3 py-1.5">
                      <span className="text-sidebar-foreground/40 text-[11px] font-semibold tracking-wider uppercase">
                        {section.title}
                      </span>
                    </div>

                    <nav className="flex flex-col gap-0.5">
                      <AnimatePresence mode="popLayout">
                        {section.items.map((item) => {
                          const isActive =
                            pathname === item.href || pathname.startsWith(item.href + '/')

                          return (
                            <motion.div
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              initial={{ opacity: 0 }}
                              key={item.href}
                              layout
                              transition={{
                                layout: {
                                  duration: 0.3,
                                  ease: [0.16, 1, 0.3, 1],
                                },
                                opacity: {
                                  duration: 0.15,
                                },
                              }}
                            >
                              <Button
                                asChild
                                className={cn(
                                  'group relative h-auto min-h-10 w-full justify-start rounded-xl px-3 py-2 transition-all duration-200',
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
                                  className="flex w-full items-center gap-3"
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

                                  <span className="flex-1 leading-5 wrap-break-word whitespace-normal transition-all duration-200">
                                    {item.label}
                                  </span>
                                </Link>
                              </Button>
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
