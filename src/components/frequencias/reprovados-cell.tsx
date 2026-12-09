'use client'

import { AlertTriangle } from 'lucide-react'

import { cn, formatNumber } from '@/lib/utils'

/**
 * Célula compartilhada que exibe a quantidade de disciplinas reprovadas por
 * frequência em um grupo (classe, professor, disciplina), destacando em vermelho
 * quando há ao menos uma reprovação.
 */
export function ReprovadosCell({ count }: { count: number }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium tabular-nums',
        count > 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground',
      )}
    >
      {count > 0 && <AlertTriangle className="size-3" />}
      {formatNumber(count)}
    </span>
  )
}
