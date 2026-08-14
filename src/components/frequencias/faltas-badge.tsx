'use client'

import { AlertTriangle, CheckCircle2, Gauge, type LucideIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { isReprovadoPorFalta } from '@/lib/frequencias'
import { cn, formatPercentValue } from '@/lib/utils'

interface FaltasBadgeProps {
  className?: string
  /**
   * Percentual de faltas acumulado (percentual_faltas_total).
   * Aceita `null` — o contrato da API permite campos nulos;
   * nesse caso um badge neutro "Sem dados" é exibido.
   */
  percent: null | number
  showIcon?: boolean
  size?: 'md' | 'sm'
}

interface FaltasConfig {
  icon: LucideIcon
  label: string
  style: string
}

/**
 * Badge padronizado de percentual de faltas (ícone + cor + texto).
 *
 * Faixas (mesmas usadas no Ranking de Faltas):
 * - `> 25%` → "Reprovado por Frequência" (vermelho) — 25% exato não reprova
 * - `10–25%` → "Atenção" (âmbar)
 * - `< 10%` → "Normal" (verde)
 *
 * Formatação pt-BR (vírgula + sinal %).
 */
export function FaltasBadge({
  className,
  percent,
  showIcon = true,
  size = 'sm',
}: FaltasBadgeProps) {
  if (percent === null) {
    return (
      <Badge
        className={cn(
          'font-medium',
          size === 'sm' ? 'h-5 px-2 text-[11px]' : 'h-6 px-2.5 text-xs',
          'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300',
          className,
        )}
        variant="secondary"
      >
        Sem dados
      </Badge>
    )
  }

  const config = getFaltasConfig(percent)
  const Icon = config.icon

  return (
    <Badge
      className={cn(
        'font-medium tabular-nums',
        size === 'sm' ? 'h-5 px-2 text-[11px]' : 'h-6 px-2.5 text-xs',
        config.style,
        className,
      )}
      variant="secondary"
    >
      {showIcon && <Icon />}
      {config.label}
      <span className="opacity-80">{formatPercentValue(percent, 1)}</span>
    </Badge>
  )
}

function getFaltasConfig(percent: number): FaltasConfig {
  if (isReprovadoPorFalta(percent)) {
    return {
      icon: AlertTriangle,
      label: 'Reprovado por Frequência',
      style: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    }
  }
  if (percent >= 10) {
    return {
      icon: Gauge,
      label: 'Atenção',
      style: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    }
  }
  return {
    icon: CheckCircle2,
    label: 'Normal',
    style: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  }
}
