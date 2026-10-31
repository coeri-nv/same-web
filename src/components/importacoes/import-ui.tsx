'use client'

import { useEffect, useState } from 'react'

import type { ApiImportErrorDTO } from '@/types/api'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

// ── Animated counter ──

export function AnimatedNumber({ className, value }: { className?: string; value: number }) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    if (value === 0) return

    const duration = 800
    const startTime = performance.now()

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(Math.round(value * eased))

      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        setDisplayValue(value)
      }
    }

    requestAnimationFrame(animate)
  }, [value])

  return <span className={className}>{displayValue.toLocaleString('pt-BR')}</span>
}

export function ImportErrorRow({
  error,
  registrationLabel = 'Matrícula do estudante',
}: {
  /** Tooltip do campo `registration` — por padrão, matrícula (matrículas/frequências);
   * na importação de estágios, o ID externo do relatório. */
  error: ApiImportErrorDTO
  registrationLabel?: string
}) {
  return (
    <TooltipProvider>
      <div className="border-b px-3 py-2.5 last:border-b-0">
        <div className="mb-1 flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="bg-destructive/10 text-destructive flex h-5 w-10 shrink-0 cursor-default items-center justify-center rounded text-[10px] font-bold">
                {error.rowNumber}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">Linha {error.rowNumber} do arquivo</TooltipContent>
          </Tooltip>

          <span className="text-xs leading-tight font-medium">{error.error}</span>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
          {error.registration && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="cursor-default font-mono">{error.registration}</span>
              </TooltipTrigger>
              <TooltipContent side="top">{registrationLabel}</TooltipContent>
            </Tooltip>
          )}
          {error.studentName && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="cursor-default">{error.studentName}</span>
              </TooltipTrigger>
              <TooltipContent side="top">Nome do estudante</TooltipContent>
            </Tooltip>
          )}
          {error.column && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground/60 cursor-default">
                  Coluna: <span className="font-mono">{error.column}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent side="top">Coluna onde o erro ocorreu</TooltipContent>
            </Tooltip>
          )}
          {error.value && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground/60 cursor-default">
                  Valor:{' '}
                  <span className="font-mono">
                    {error.value.length > 40 ? `${error.value.slice(0, 40)}...` : error.value}
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs break-all" side="top">
                {error.value.length > 40 ? `Valor informado: ${error.value}` : 'Valor informado'}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}

export function StatCard({
  animatedValue,
  color,
  delay = 0,
  highlighted,
  icon,
  label,
  tooltip,
  value,
  valueClassName,
  valueSuffix,
}: {
  animatedValue?: number
  color: string
  delay?: number
  highlighted?: boolean
  icon: React.ReactNode
  label: string
  tooltip?: string
  value?: string
  valueClassName?: string
  valueSuffix?: string
}) {
  return (
    <div
      className={`animate-in fade-in slide-in-from-bottom-3 space-y-0.5 rounded-lg px-3 py-2.5 duration-500 ${
        highlighted ? 'bg-destructive/5 border-destructive/20 border' : 'bg-muted/40'
      }`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        <div className={`flex size-5 shrink-0 items-center justify-center rounded ${color}`}>
          {icon}
        </div>
        <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
          {label}
        </span>
        {tooltip && (
          <span
            className="text-muted-foreground/30 hover:text-muted-foreground/70 ml-auto inline-flex size-3.5 shrink-0 items-center justify-center rounded-full transition-colors"
            title={tooltip}
          >
            <svg
              className="size-3"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          </span>
        )}
      </div>
      <p className={`text-base font-semibold tabular-nums ${valueClassName ?? ''}`}>
        {animatedValue !== undefined ? <AnimatedNumber value={animatedValue} /> : value}
        {valueSuffix && (
          <span className="text-muted-foreground ml-0.5 text-xs font-normal">{valueSuffix}</span>
        )}
      </p>
    </div>
  )
}
