'use client'

import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import type { ExportColumn, ExportConfig } from '@/lib/export'

import { toApiError } from '@/lib/errors'
import { exportData } from '@/lib/export'
import { handleApiError } from '@/lib/toast-errors'

interface UseExportOptions<T> {
  /** Column definitions for export */
  columns: ExportColumn<T>[]
  /** All data rows (already filtered and sorted, no pagination) */
  data: T[]
  /** Unique report key for file naming */
  reportKey: string
  /** Report title */
  title: string
}

interface UseExportReturn {
  /** Error message if the last export failed */
  error: null | string
  /** Export to XLSX */
  handleExport: () => Promise<void>
  /** Whether an export is currently in progress */
  loading: boolean
}

/**
 * Hook that manages export state and execution for a given report configuration.
 *
 * @example
 * ```tsx
 * const { loading, handleExport } = useExport({
 *   columns: studentExportColumns,
 *   data: filteredRows,
 *   title: 'Estudantes',
 *   reportKey: 'estudantes',
 * })
 *
 * <ExportButton loading={loading} onExport={handleExport} />
 * ```
 */
export function useExport<T>({
  columns,
  data,
  reportKey,
  title,
}: UseExportOptions<T>): UseExportReturn {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<null | string>(null)

  const handleExport = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const config: ExportConfig<T> = {
        columns,
        data,
        reportKey,
        title,
      }

      await exportData(config)

      // Show success toast with the generated file name
      const today = new Date().toISOString().split('T')[0]
      toast.success(`${title} exportado com sucesso!`, {
        description: `Arquivo: ${reportKey}-${today}.xlsx`,
        duration: 5_000,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao exportar relatório'
      setError(message)
      console.error('[Export Error]', err)

      handleApiError(toApiError(err), {
        fallbackMessage: 'Erro ao exportar relatório',
      })
    } finally {
      setLoading(false)
    }
  }, [columns, data, title, reportKey])

  return { error, handleExport, loading }
}
