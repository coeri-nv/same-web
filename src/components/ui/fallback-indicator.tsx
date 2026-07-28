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
