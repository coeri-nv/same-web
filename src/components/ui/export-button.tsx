'use client'

import { Download, FileDown, FileSpreadsheet, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export interface ExportButtonProps {
  /** Optional CSS class */
  className?: string
  /** Whether the button is disabled */
  disabled?: boolean
  /** Suggested file name (without extension) */
  fileName?: string
  /** Optional label for the button. Default: "Exportar" */
  label?: string
  /** Whether the export is currently loading */
  loading?: boolean
  /** Callback when an export format is selected */
  onExport: (format: ExportFormat) => void
  /** Whether PDF export is enabled. Default: true */
  pdf?: boolean
  /** Visual variant: default (with label) or icon (icon-only) */
  variant?: 'default' | 'icon'
  /** Whether XLSX export is enabled. Default: true */
  xlsx?: boolean
}

export type ExportFormat = 'pdf' | 'xlsx'

export function ExportButton({
  className,
  disabled = false,
  fileName,
  label = 'Exportar',
  loading = false,
  onExport,
  pdf = true,
  variant = 'default',
  xlsx: xlsxEnabled = true,
}: ExportButtonProps) {
  const [open, setOpen] = useState(false)

  const hasMultipleFormats = pdf && xlsxEnabled
  const anyFormatEnabled = pdf || xlsxEnabled

  if (!anyFormatEnabled) return null

  // Single format — render a simple button
  if (!hasMultipleFormats) {
    const format: ExportFormat = pdf ? 'pdf' : 'xlsx'
    return (
      <Button
        className={cn('gap-1.5 text-xs', className)}
        disabled={disabled || loading}
        onClick={() => onExport(format)}
        size={variant === 'icon' ? 'icon' : 'sm'}
      >
        {loading ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Download className="size-3.5" />
        )}
        {variant === 'default' && (loading ? 'Exportando...' : label)}
      </Button>
    )
  }

  // Multiple formats — render a dropdown
  return (
    <DropdownMenu onOpenChange={setOpen} open={open}>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn('gap-1.5 text-xs', className)}
          disabled={disabled || loading}
          size="sm"
        >
          {loading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          {loading ? 'Exportando...' : label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {pdf && (
          <DropdownMenuItem
            className="gap-2 text-xs"
            disabled={loading}
            onClick={() => {
              onExport('pdf')
              setOpen(false)
            }}
          >
            <FileDown className="size-3.5" />
            <div className="flex flex-col">
              <span>Exportar PDF</span>
              {fileName && (
                <span className="text-muted-foreground text-[10px] font-normal">
                  {fileName}.pdf
                </span>
              )}
            </div>
          </DropdownMenuItem>
        )}
        {xlsxEnabled && (
          <DropdownMenuItem
            className="gap-2 text-xs"
            disabled={loading}
            onClick={() => {
              onExport('xlsx')
              setOpen(false)
            }}
          >
            <FileSpreadsheet className="size-3.5" />
            <div className="flex flex-col">
              <span>Exportar XLSX</span>
              {fileName && (
                <span className="text-muted-foreground text-[10px] font-normal">
                  {fileName}.xlsx
                </span>
              )}
            </div>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
