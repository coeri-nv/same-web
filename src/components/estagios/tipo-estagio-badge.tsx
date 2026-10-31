import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const TIPO_STYLES: Record<string, string> = {
  'Não Obrigatório':
    'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/30',
  Obrigatório:
    'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30',
}

const DEFAULT_STYLE =
  'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50'

interface TipoEstagioBadgeProps {
  className?: string
  tipo: string
}

/** Badge for estágio type values returned by /estagios (Obrigatório / Não Obrigatório). */
export function TipoEstagioBadge({ className, tipo }: TipoEstagioBadgeProps) {
  const style = TIPO_STYLES[tipo] ?? DEFAULT_STYLE
  return (
    <Badge className={cn(style, 'font-medium', className)} variant="secondary">
      {tipo}
    </Badge>
  )
}
