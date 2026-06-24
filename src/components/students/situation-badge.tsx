import type { StudentSituation } from '@/types'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const situationStyles: Record<StudentSituation, string> = {
  Concluinte:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
  Cursando:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
  Evadido:
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  Formado:
    'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/30',
  Jubilado:
    'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900/30',
  Trancado:
    'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30',
}

interface SituationBadgeProps {
  className?: string
  situacao: StudentSituation
}

export function SituationBadge({ className, situacao }: SituationBadgeProps) {
  return (
    <Badge className={cn(situationStyles[situacao], 'font-medium', className)} variant="secondary">
      {situacao}
    </Badge>
  )
}
