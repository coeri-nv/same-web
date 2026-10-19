import type { Metadata } from 'next'

import { Home, LayoutDashboard } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Página não encontrada',
}

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6 text-center">
        {/* Error Code */}
        <div className="relative">
          <span
            className={cn(
              'pointer-events-none text-[120px] leading-none font-bold select-none md:text-[180px]',
              'from-primary/20 bg-linear-to-b to-transparent bg-clip-text text-transparent',
            )}
          >
            404
          </span>
          <span className="text-muted-foreground absolute inset-0 flex items-center justify-center text-[80px] leading-none font-bold md:text-[120px]">
            404
          </span>
        </div>

        {/* Message */}
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold md:text-3xl">Página não encontrada</h1>
          <p className="text-muted-foreground max-w-md text-sm md:text-base">
            A página que você está procurando pode ter sido removida, renomeada ou está
            temporariamente indisponível.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button asChild>
            <Link href={routes.dashboard}>
              <LayoutDashboard className="size-4" />
              Ir para o Dashboard
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={routes.home}>
              <Home className="size-4" />
              Página Inicial
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
