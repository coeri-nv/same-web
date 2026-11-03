'use client'

import { Loader2, LogOut, Menu, PanelLeftClose, PanelLeftOpen, UserRound } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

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
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { broadcastLogout, subscribeToLogout, subscribeToProfileUpdated } from '@/lib/auth-broadcast'
import { authClient } from '@/lib/auth-client'
import { isAuthDisabled } from '@/lib/auth-config'
import { getLoginErrorMessage, LOGIN_NETWORK_ERROR_MESSAGE } from '@/lib/login-errors'
import { useSidebarStore } from '@/stores/sidebar-store'
import { useUserStore } from '@/stores/user-store'

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const router = useRouter()
  const authDisabled = isAuthDisabled()
  const isCollapsed = useSidebarStore((state) => state.isCollapsed)
  const toggleCollapsed = useSidebarStore((state) => state.toggleCollapsed)
  const { data: session, isPending, refetch: refetchSession } = authClient.useSession()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  // Dados do store (atualizado diretamente pelo profile page)
  const storeUser = useUserStore((state) => state.user)

  // Prioriza o store (dados frescos) e faz fallback para a sessão do Better Auth
  const user = useMemo(() => {
    if (storeUser) {
      return {
        email: storeUser.email,
        name: storeUser.name,
      }
    }
    return session?.user ?? null
  }, [storeUser, session])

  // Logout feito em outra aba → redireciona esta aba para o login imediatamente
  useEffect(() => {
    return subscribeToLogout(() => {
      router.push(routes.login)
      router.refresh()
    })
  }, [router])

  // Perfil atualizado (ex.: e-mail trocado) → refaz o fetch da sessão no header
  useEffect(() => {
    return subscribeToProfileUpdated(() => {
      void refetchSession()
    })
  }, [refetchSession])

  function handleLogout() {
    setIsSigningOut(true)
    void authClient
      .signOut()
      .then((result) => {
        // Só avisa as outras abas se a sessão foi realmente revogada no backend
        if (!result.error) broadcastLogout()
        // Limpa o store do usuário
        useUserStore.getState().setUser(null)
        if (result.error) {
          // O proxy já limpou o cookie local no sign-out resiliente (ex.: 403 CSRF
          // origem não confiável) — avisamos o problema, mas seguimos para o
          // login para não deixar o usuário preso no app.
          toast.error(getLoginErrorMessage(result.error))
        }
        router.push(routes.login)
        router.refresh()
      })
      .catch(() => {
        toast.error(LOGIN_NETWORK_ERROR_MESSAGE)
        setIsSigningOut(false)
      })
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

      {/* Desktop sidebar toggle */}
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              aria-controls="app-sidebar"
              aria-expanded={!isCollapsed}
              className="hidden lg:inline-flex"
              onClick={toggleCollapsed}
              size="icon"
              variant="ghost"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="size-5" />
              ) : (
                <PanelLeftClose className="size-5" />
              )}
              <span className="sr-only">
                {isCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="bottom">
            {isCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'} (Ctrl+B)
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* System info */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-center gap-2">
          <h1 className="text-sm font-semibold lg:text-base">SAME</h1>
          <Badge className="hidden text-[10px] font-normal sm:inline-flex" variant="default">
            CEREL
          </Badge>
        </div>
        <p className="text-muted-foreground text-[11px] leading-tight">IFMS Campus Naviraí</p>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <ModeToggle />

        {authDisabled ? (
          // Modo sem autenticação (NEXT_PUBLIC_DISABLE_AUTH=true): não há
          // sessão a exibir — sinaliza o modo em vez de menu de usuário.
          <Badge className="hidden text-[10px] font-normal sm:inline-flex" variant="secondary">
            Sem autenticação
          </Badge>
        ) : isPending && !storeUser ? (
          // Sessão ainda carregando e store vazio — skeleton imitando o
          // estado carregado (avatar + nome + e-mail), sem pular o layout.
          <div
            aria-live="polite"
            className="flex cursor-progress items-center gap-2 px-1.5"
            role="status"
          >
            <span className="sr-only">Carregando informações do usuário…</span>
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="hidden min-w-0 flex-col gap-1.5 md:flex">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-2 w-40" />
            </div>
          </div>
        ) : user ? (
          <DropdownMenu onOpenChange={setIsUserMenuOpen} open={isUserMenuOpen}>
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      aria-label="Menu do usuário"
                      className="flex cursor-pointer items-center gap-2 px-1.5"
                      variant="ghost"
                    >
                      <Avatar className="size-8">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
                          {getInitials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="hidden min-w-0 flex-col text-left md:flex">
                        <span className="max-w-40 truncate text-xs font-medium">{user.name}</span>
                        <span className="text-muted-foreground max-w-40 truncate text-[11px]">
                          {user.email}
                        </span>
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                {!isUserMenuOpen && (
                  <TooltipContent className="text-xs" side="bottom">
                    Menu do usuário
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="text-muted-foreground truncate text-xs">{user.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={routes.perfil}>
                  <UserRound className="size-4" />
                  Meu perfil
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isSigningOut}
                onClick={() => handleLogout()}
                variant="destructive"
              >
                {isSigningOut ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-4" />
                )}
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </header>
  )
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
