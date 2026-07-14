'use client'

import { Download, Loader2, RefreshCw } from 'lucide-react'
import { useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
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
  /** Callback to refresh/reload data from the API */
  onRefresh?: () => void
  /** Whether a refresh is currently in progress (from the parent hook) */
  refreshing?: boolean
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
  onRefresh,
  refreshing = false,
  tooltip,
}: ExportButtonProps) {
  const [isRefreshPending, startRefreshTransition] = useTransition()

  const isRefreshing = refreshing || isRefreshPending

  const exportButton = (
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
    <div className="flex items-center gap-1.5">
      {/* Refresh button */}
      {onRefresh && (
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                className="size-8 shrink-0"
                disabled={disabled || isRefreshing}
                onClick={() => startRefreshTransition(() => onRefresh())}
                size="icon"
                variant="outline"
              >
                <RefreshCw className={cn('size-3.5', isRefreshing && 'animate-spin')} />
                <span className="sr-only">Recarregar dados</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent className="text-xs" side="top">
              {isRefreshing ? 'Recarregando...' : 'Recarregar dados'}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}

      {/* Separator when both buttons are shown */}
      {onRefresh && <Separator className="h-8" orientation="vertical" />}

      {/* Export button */}
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>{exportButton}</TooltipTrigger>
          <TooltipContent className="text-xs" side="top">
            {tooltip ?? (fileName ? `Exportar ${fileName}.xlsx` : 'Exportar dados em XLSX')}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}
