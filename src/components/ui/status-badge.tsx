import type { StatusTone } from '@/lib/utils'

import { Badge } from '@/components/ui/badge'
import { cn, getStatusTone } from '@/lib/utils'

interface StatusBadgeProps {
  /**
   * Texto livre do acompanhamento (TCC, estágio ou atividades complementares).
   * `null`/vazio é exibido como "—" (não informado).
   */
  value: null | string
}

const TONE_CLASSES: Record<StatusTone, string> = {
  concluido: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  emAndamento: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  neutro: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
}

/**
 * Badge que exibe o texto dinâmico de acompanhamento vindo da importação
 * (ex.: "Aprovado por Nota", "Em curso", "Concluído"). A cor é uma heurística
 * sobre o texto: verde para concluído/aprovado, âmbar para em andamento e
 * cinza para o restante.
 *
 * @example
 * <StatusBadge value={row.vinculo.tcc} />
 */
export function StatusBadge({ value }: StatusBadgeProps) {
  const texto = value?.trim()

  if (!texto) {
    return <span className="text-muted-foreground text-xs">—</span>
  }

  return (
    <Badge
      className={cn('max-w-45 truncate font-medium', TONE_CLASSES[getStatusTone(texto)])}
      title={texto}
      variant="secondary"
    >
      {texto}
    </Badge>
  )
}
