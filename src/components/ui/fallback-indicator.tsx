'use client'

import { HelpCircle } from 'lucide-react'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface FallbackIndicatorProps {
  /**
   * Tooltip text explaining why the fallback was used.
   *
   * @example
   * "Data estimada pelo cálculo de meses (calendário acadêmico não disponível)"
   */
  tooltip: string
}

interface FallbackLegendProps {
  /**
   * Descrição do fallback por meses usado na página, sem ponto final.
   *
   * @example
   * "calendário acadêmico não disponível — data estimada por meses (data de ingresso + N × 6 meses)"
   */
  fallbackText: string
  /**
   * Sujeito da data ancorada por aproximação, sem ponto final.
   *
   * @example
   * "a data de ingresso"
   */
  subject: string
}

/**
 * Small icon indicator shown next to a student's name when the
 * calendar-based calculation failed and a month-based fallback was used.
 *
 * @example
 * <FallbackIndicator tooltip="Data estimada pelo cálculo de meses..." />
 */
export function FallbackIndicator({ tooltip }: FallbackIndicatorProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="shrink-0 self-center">
            <HelpCircle className="text-muted-foreground/50 size-3.5" />
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-48 text-xs" side="top">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

/**
 * Legend for the FallbackIndicator icon, rendered inside an ObservationCard.
 *
 * Explains the two reasons the icon can appear next to a student's name:
 * 1. Tolerance match — the date fell in a recess gap between semesters and was
 *    anchored to the nearest semester within ~2 months;
 * 2. Month-based fallback — the academic calendar is unavailable/incomplete.
 */
export function FallbackLegend({ fallbackText, subject }: FallbackLegendProps) {
  return (
    <p className="text-muted-foreground mt-2 text-xs">
      <strong>Ícone ao lado do nome:</strong> indica que a data foi calculada por aproximação:
      <span className="mt-1 flex items-start gap-1.5">
        <HelpCircle className="text-muted-foreground/50 size-3.5 shrink-0" />
        <span>
          <strong>Tolerância:</strong> {subject} está no intervalo entre semestres (férias/recesso)
          — foi usado o semestre mais próximo, dentro da tolerância de ~2 meses.
        </span>
      </span>
      <span className="mt-1 flex items-start gap-1.5">
        <HelpCircle className="text-muted-foreground/50 size-3.5 shrink-0" />
        <span>
          <strong>Estimativa:</strong> {fallbackText}.
        </span>
      </span>
    </p>
  )
}
