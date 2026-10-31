import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const SITUACAO_STYLES: Record<string, string> = {
  Finalizado:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
  Iniciado:
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30',
}

const DEFAULT_STYLE =
  'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50'

interface SituacaoEstagioBadgeProps {
  className?: string
  situacao: string
}

/** Badge for estágio situation values returned by /estagios. */
export function SituacaoEstagioBadge({ className, situacao }: SituacaoEstagioBadgeProps) {
  const style = SITUACAO_STYLES[situacao] ?? DEFAULT_STYLE
  return (
    <Badge className={cn(style, 'font-medium', className)} variant="secondary">
      {situacao}
    </Badge>
  )
}
