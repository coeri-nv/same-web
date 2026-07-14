'use client'

import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'

export default function StudentProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [isPending, startTransition] = useTransition()

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6 text-center">
        {/* Error Icon */}
        <div className="bg-destructive/10 flex h-16 w-16 items-center justify-center rounded-full">
          <AlertTriangle className="text-destructive h-8 w-8" />
        </div>

        {/* Message */}
        <div className="space-y-2">
          <h1 className="text-lg font-semibold md:text-xl">Erro ao carregar perfil</h1>
          <p className="text-muted-foreground max-w-sm text-sm">
            Não foi possível carregar os dados do estudante. Verifique sua conexão de rede e tente
            novamente.
          </p>
          {error.digest && (
            <p className="text-muted-foreground/50 mt-3 text-xs">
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
            <Link href={routes.estudantes}>
              <ArrowLeft className="mr-1.5 size-3.5" />
              Voltar para lista
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
