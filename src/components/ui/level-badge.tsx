import { AlertTriangle, Ban, CheckCircle2 } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Rótulos pt-BR dos níveis — fonte única para badges e exportação. */
export const LEVEL_LABELS: Record<'atencao' | 'critico' | 'normal', string> = {
  atencao: 'Atenção',
  critico: 'Crítico',
  normal: 'Normal',
}

interface LevelBadgeProps {
  level: 'atencao' | 'critico' | 'normal'
  size?: 'md' | 'sm'
}

const levelConfig = {
  atencao: {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    icon: AlertTriangle,
    label: LEVEL_LABELS.atencao,
    text: 'text-amber-700 dark:text-amber-400',
  },
  critico: {
    bg: 'bg-red-100 dark:bg-red-900/30',
    icon: Ban,
    label: LEVEL_LABELS.critico,
    text: 'text-red-700 dark:text-red-400',
  },
  normal: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: CheckCircle2,
    label: LEVEL_LABELS.normal,
    text: 'text-emerald-700 dark:text-emerald-400',
  },
}

export function getLevelFromPercent(elapsedPercent: number): 'atencao' | 'critico' | 'normal' {
  if (elapsedPercent >= 75) return 'critico'
  if (elapsedPercent >= 50) return 'atencao'
  return 'normal'
}

export function LevelBadge({ level, size = 'md' }: LevelBadgeProps) {
  const config = levelConfig[level]
  const Icon = config.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]',
        config.bg,
        config.text,
      )}
    >
      <Icon className={size === 'sm' ? 'size-2.5' : 'size-3'} />
      {config.label}
    </span>
  )
}
