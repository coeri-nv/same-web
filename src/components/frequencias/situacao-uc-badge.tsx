import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const SITUACAO_STYLES: Record<string, string> = {
  'Aprovado por Nota':
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
  'Em curso':
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
  Reprovado:
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  'Reprovado por Frequência':
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  'Reprovado por Nota':
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30',
  Trancada:
    'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30',
}

const DEFAULT_STYLE =
  'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50'

interface UcSituationBadgeProps {
  className?: string
  situacao: string
}

/** Badge for Unidade Curricular (UC) situation values returned by /frequencias. */
export function UcSituationBadge({ className, situacao }: UcSituationBadgeProps) {
  const style = SITUACAO_STYLES[situacao] ?? DEFAULT_STYLE
  return (
    <Badge className={cn(style, 'font-medium', className)} variant="secondary">
      {situacao}
    </Badge>
  )
}
