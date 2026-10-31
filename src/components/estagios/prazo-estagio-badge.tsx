import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { Badge } from '@/components/ui/badge'
import { getPrazoEstagio, PRAZO_LABELS, type PrazoEstagio } from '@/lib/estagios'
import { cn } from '@/lib/utils'

const PRAZO_STYLES: Record<PrazoEstagio, string> = {
  atrasado:
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  em_dia:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
  futuro:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
}

interface PrazoEstagioBadgeProps {
  className?: string
  estagio: Estagio
}

/**
 * Badge do status de prazo do estágio — Em dia (verde), Atrasado (vermelho) e
 * Futuro (azul). O prazo é derivado das datas do próprio estágio:
 * início no futuro = Futuro; previsão vencida sem fechamento = Atrasado;
 * caso contrário = Em dia.
 */
export function PrazoEstagioBadge({ className, estagio }: PrazoEstagioBadgeProps) {
  const prazo = getPrazoEstagio(estagio)
  return (
    <Badge className={cn(PRAZO_STYLES[prazo], 'font-medium', className)} variant="secondary">
      {PRAZO_LABELS[prazo]}
    </Badge>
  )
}
