import type { Column } from '@/components/ui/data-table'

import type { ExportColumn } from './types'

/**
 * Converts an array of DataTable Column definitions to ExportColumn definitions,
 * filtering out nulls (action columns).
 */
export function columnsToExportColumns<T>(columns: Column<T>[]): ExportColumn<T>[] {
  return columns
    .map((col) => columnToExportColumn(col))
    .filter((col): col is ExportColumn<T> => col !== null)
}

/**
 * Converts a DataTable Column definition to an ExportColumn definition.
 *
 * - Uses `col.exportAccessor` if provided (for custom cell renderers).
 * - Otherwise resolves the value via dot-notation from `col.accessorKey`.
 * - Action columns (header === 'Ação' or 'Ações') are excluded by default.
 */
export function columnToExportColumn<T>(col: Column<T>): ExportColumn<T> | null {
  // Append " (%)" to headers for percentage columns, unless the header already mentions "%"
  const header =
    col.exportFormat === 'percentage' && !col.header.includes('%')
      ? `${col.header} (%)`
      : col.header

  // Skip action columns
  if (header === 'Ação' || header === 'Ações') return null

  if (col.exportAccessor) {
    return {
      accessor: col.exportAccessor,
      format: col.exportFormat,
      header,
      type: col.exportType,
    }
  }

  const key = String(col.accessorKey)

  return {
    accessor: (row: T) => {
      const value = resolvePath(row, key)
      if (value === null || value === undefined) return ''
      if (typeof value === 'number') return value
      return String(value)
    },
    format: col.exportFormat,
    header,
    type: col.exportType,
  }
}

/**
 * Resolves a dot-notation path on an object (e.g. "student.curso").
 */
function resolvePath(obj: unknown, path: string): unknown {
  return path.split('.').reduce((acc: unknown, key: string) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key]
    }
    return undefined
  }, obj)
}
