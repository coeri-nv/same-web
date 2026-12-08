import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { Badge } from '@/components/ui/badge'
import { getPrazoEstagio, PRAZO_LABELS, type PrazoEstagio } from '@/lib/estagios'
import { cn } from '@/lib/utils'

const PRAZO_STYLES: Record<PrazoEstagio, string> = {
  atrasado:
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  finalizado_com_atraso:
    'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/30',
  finalizado_no_prazo:
    'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/30',
  futuro:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
  no_prazo:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
  sem_previsao:
    'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60',
}

interface PrazoEstagioBadgeProps {
  className?: string
  estagio: Estagio
}

/**
 * Badge do status de prazo do estágio, cobrindo as seis categorias derivadas
 * das datas do próprio registro (ver `getPrazoEstagio`): atrasado, finalizado
 * com atraso, sem previsão, no prazo, finalizado no prazo e futuro.
 */
export function PrazoEstagioBadge({ className, estagio }: PrazoEstagioBadgeProps) {
  const prazo = getPrazoEstagio(estagio)
  return (
    <Badge className={cn(PRAZO_STYLES[prazo], 'font-medium', className)} variant="secondary">
      {PRAZO_LABELS[prazo]}
    </Badge>
  )
}
