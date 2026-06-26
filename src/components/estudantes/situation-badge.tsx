import type { StudentSituation } from '@/types'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const situationStyles: Record<StudentSituation, string> = {
  Concluinte:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
  Cursando:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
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
