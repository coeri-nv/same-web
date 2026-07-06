'use client'

import { Download, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export interface ExportButtonProps {
  /** Optional CSS class */
  className?: string
  /** Whether the button is disabled */
  disabled?: boolean
  /** Suggested file name (without extension) */
  fileName?: string
  /** Optional label for the button. Default: \"Exportar\" */
  label?: string
  /** Whether the export is currently loading */
  loading?: boolean
  /** Callback when the export is triggered */
  onExport: () => void
  /** Optional tooltip text */
  tooltip?: string
  /** Visual variant: default (with label) or icon (icon-only) */
  variant?: 'default' | 'icon'
}

export function ExportButton({
  className,
  disabled = false,
  fileName,
  label = 'Exportar XLSX',
  loading = false,
  onExport,
  tooltip,
}: ExportButtonProps) {
  const button = (
    <Button
      className={cn('gap-1.5 text-xs', className)}
      disabled={disabled || loading}
      onClick={onExport}
      size="sm"
    >
      {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
      {loading ? 'Exportando...' : label}
    </Button>
  )

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent className="text-xs" side="top">
          {tooltip ?? (fileName ? `Exportar ${fileName}.xlsx` : 'Exportar dados em XLSX')}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
