'use client'

import { LayoutDashboard, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [isPending, startTransition] = useTransition()

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6 text-center">
        {/* Error Icon */}
        <div className="relative">
          <span
            className={cn(
              'pointer-events-none text-[120px] leading-none font-bold select-none md:text-[180px]',
              'from-destructive/20 bg-linear-to-b to-transparent bg-clip-text text-transparent',
            )}
          >
            !
          </span>
          <span className="text-destructive/60 absolute inset-0 flex items-center justify-center text-[80px] leading-none font-bold md:text-[120px]">
            !
          </span>
        </div>

        {/* Message */}
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold md:text-3xl">Algo deu errado</h1>
          <p className="text-muted-foreground max-w-md text-sm md:text-base">
            Ocorreu um erro inesperado ao carregar esta página. Tente novamente ou volte para o
            início.
          </p>
          {error.digest && (
            <p className="text-muted-foreground/50 mt-4 text-xs">
              Código do erro: <code className="font-mono">{error.digest}</code>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button disabled={isPending} onClick={() => startTransition(() => reset())}>
            <RefreshCw className={cn('mr-1.5 size-3.5', isPending && 'animate-spin')} />
            {isPending ? 'Recarregando...' : 'Tentar novamente'}
          </Button>
          <Button asChild variant="outline">
            <Link href={routes.dashboard}>
              <LayoutDashboard className="size-4" />
              Ir para o Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
