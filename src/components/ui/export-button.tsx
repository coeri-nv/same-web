'use client'

import { Download, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
}: ExportButtonProps) {
  return (
    <Button
      className={cn('gap-1.5 text-xs', className)}
      disabled={disabled || loading}
      onClick={onExport}
      size="sm"
      title={fileName ? `${fileName}.xlsx` : undefined}
    >
      {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
      {loading ? 'Exportando...' : label}
    </Button>
  )
}
