'use client'

import type { ReactNode } from 'react'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface InfoTooltipProps {
  className?: string
  /** Texto/elemento exibido no tooltip */
  content: ReactNode
  side?: 'bottom' | 'left' | 'right' | 'top'
}

/** Ícone "ⓘ" com tooltip, usado nos títulos dos cards do dashboard. */
export function InfoTooltip({ className = 'text-xs', content, side = 'top' }: InfoTooltipProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
        </TooltipTrigger>
        <TooltipContent className={className} side={side}>
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
