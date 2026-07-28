import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  completed: boolean
}

/**
 * Badge that shows \"Concluído\" (green) or \"Pendente\" (gray) status.
 * Used for TCC, Estágio, and Atividades Complementares in the concluintes page.
 *
 * @example
 * <StatusBadge completed={row.vinculo.tcc} />
 */
export function StatusBadge({ completed }: StatusBadgeProps) {
  return (
    <Badge
      className={cn(
        'font-medium',
        completed
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
          : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
      )}
      variant="secondary"
    >
      {completed ? '✓ Concluído' : 'Pendente'}
    </Badge>
  )
}
