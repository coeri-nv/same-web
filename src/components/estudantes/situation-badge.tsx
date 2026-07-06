import type { StudentSituation } from '@/types'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const situationStyles: Partial<Record<StudentSituation, string>> = {
  Concluinte:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
  Cursando:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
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
