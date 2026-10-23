import type { StudentSituation } from '@/types'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const situationStyles: Partial<Record<StudentSituation, string>> = {
  'Aluno especial':
    'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400 hover:bg-pink-100 dark:hover:bg-pink-900/30',
  Concluído:
    'bg-lime-100 text-lime-800 dark:bg-lime-900/30 dark:text-lime-400 hover:bg-lime-100 dark:hover:bg-lime-900/30',
  Desligado:
    'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900/30',
  'Em curso':
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
  Evadido:
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  'Integralizado em fase escolar':
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
  Ouvinte:
    'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/30',
  'Regime domiciliar':
    'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/30',
  Trancado:
    'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30',
}

const DEFAULT_BADGE_STYLE =
  'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50'

interface SituationBadgeProps {
  className?: string
  situacao: string
}

export function SituationBadge({ className, situacao }: SituationBadgeProps) {
  const style = situationStyles[situacao as StudentSituation] ?? DEFAULT_BADGE_STYLE
  return (
    <Badge className={cn(style, 'font-medium', className)} variant="secondary">
      {situacao}
    </Badge>
  )
}
