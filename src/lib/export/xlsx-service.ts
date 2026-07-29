import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'

import type { ExportColumn, ExportConfig } from './types'

/**
 * Auto-calculates column widths based on header and data content.
 */
export function calculateColumnWidths<T>(columns: ExportColumn<T>[], data: T[]): number[] {
  return columns.map((col) => {
    const headerLen = col.header.length
    let maxDataLen = 0

    // Sample up to 1000 rows for performance
    const sampleSize = Math.min(data.length, 1000)
    for (let i = 0; i < sampleSize; i++) {
      const { value } = resolveCellValue(data[i], col)
      const len = String(value).length
      if (len > maxDataLen) maxDataLen = len
    }

    // Use the larger of header or data, capped, with padding
    const colWidth = Math.max(headerLen, maxDataLen) + 3
    return Math.min(Math.max(colWidth, 10), 60)
  })
}

/**
 * Generates an XLSX workbook from the given report config and triggers download.
 */
export async function exportToXlsx<T>(config: ExportConfig<T>): Promise<void> {
  const { columns, data, reportKey, title } = config

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'SAME'
  workbook.created = new Date()

  const worksheet = workbook.addWorksheet(title.slice(0, 31)) // Excel sheet name max 31 chars

  // --- Define columns with widths ---
  const widths = calculateColumnWidths(columns, data)
  worksheet.columns = columns.map((col, idx) => ({
    header: col.header,
    key: `col_${idx}`,
    width: widths[idx],
  }))

  // --- Freeze first row (header) ---
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]

  // --- Style the header row ---
  const headerRow = worksheet.getRow(1)
  headerRow.font = { bold: true, name: 'Calibri', size: 11 }
  headerRow.fill = {
    fgColor: { argb: 'FFE0E0E0' },
    pattern: 'solid',
    type: 'pattern',
  }
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' }
  headerRow.height = 20

  // --- Add data rows ---
  for (const row of data) {
    const rowValues: Record<string, number | string> = {}
    for (let idx = 0; idx < columns.length; idx++) {
      const { value } = resolveCellValue(row, columns[idx])
      rowValues[`col_${idx}`] = value
    }
    worksheet.addRow(rowValues)
  }

  // --- AutoFilter on the header row ---
  if (columns.length > 0) {
    const lastColLetter = String.fromCharCode(64 + columns.length)
    const range = `A1:${lastColLetter}${data.length + 1}`
    worksheet.autoFilter = range
  }

  // --- Apply number format for numeric columns ---
  if (data.length > 0) {
    for (let idx = 0; idx < columns.length; idx++) {
      const col = columns[idx]
      const colKey = idx + 1 // ExcelJS column index is 1-based

      // Set text format for string columns (preserves leading zeros in matrícula, etc.)
      if (col.type === 'string') {
        for (let rowIdx = 2; rowIdx <= data.length + 1; rowIdx++) {
          const cell = worksheet.getCell(rowIdx, colKey)
          cell.numFmt = '@'
        }
      }

      // Percentage format: show number with % symbol (e.g., 45.48 displays as 45,48% in Brazilian Excel)
      if (col.format === 'percentage') {
        for (let rowIdx = 2; rowIdx <= data.length + 1; rowIdx++) {
          const cell = worksheet.getCell(rowIdx, colKey)
          if (typeof cell.value === 'number') {
            cell.numFmt = '#,##0.00"%"'
          }
        }
      }

      // Number format for numeric columns (integer, no decimal places)
      if (col.type === 'number') {
        for (let rowIdx = 2; rowIdx <= data.length + 1; rowIdx++) {
          const cell = worksheet.getCell(rowIdx, colKey)
          if (typeof cell.value === 'number') {
            cell.numFmt = '#,##0'
          }
        }
      }
    }
  }

  // --- Generate buffer and download ---
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const today = new Date().toISOString().split('T')[0]
  saveAs(blob, `${reportKey}-${today}.xlsx`)
}

/**
 * Formats a date for Excel display in Brazilian format (DD/MM/YYYY).
 * Handles Date objects, ISO date strings, and Date toString() output,
 * avoiding timezone day shifts by using UTC for Date objects and GMT strings.
 */
export function formatDate(value: Date | null | number | string | undefined): string {
  if (!value) return ''

  // Handle Date objects directly — use UTC to avoid timezone day shift
  // (e.g. new Date("2024-02-05") = midnight UTC, which is previous day in Brazil)
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
  }

  const str = String(value).trim()

  // ISO date-only format (YYYY-MM-DD) — parse as local to avoid UTC timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [year, month, day] = str.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date.toLocaleDateString('pt-BR')
  }

  // ISO date with time (YYYY-MM-DD HH:mm:ss or YYYY-MM-DDTHH:mm:ss) — show as "DD/MM/YYYY"
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(str)) {
    const [datePart] = str.split(/[T ]/)
    const [year, month, day] = datePart.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date.toLocaleDateString('pt-BR')
  }

  // Try parsing as a Date string — if it contains GMT offset, use UTC to get intended date
  const date = new Date(str)
  if (!isNaN(date.getTime())) {
    if (/GMT[+-]/.test(str)) {
      return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' })
    }
    return date.toLocaleDateString('pt-BR')
  }

  // Fallback: return the original string
  return str
}

/**
 * Extracts the plain text value from a cell, resolving accessor.
 * For date columns, formats as Brazilian date (DD/MM/YYYY).
 * For percentage columns, returns the raw number (Excel handles formatting).
 */
export function resolveCellValue<T>(
  row: T,
  col: ExportColumn<T>,
): { type: 'date' | 'number' | 'string'; value: number | string } {
  const raw = col.accessor(row)
  const resolvedType = col.type ?? (typeof raw === 'number' ? 'number' : 'string')

  // Percentage format: return the raw number — Excel's custom number format (#,##0.00"%") handles display
  if (col.format === 'percentage' && raw != null && !isNaN(Number(raw))) {
    return { type: 'number', value: Number(raw) }
  }

  if (resolvedType === 'date') {
    return { type: 'string', value: formatDate(raw) }
  }

  if (resolvedType === 'number' && raw != null && !isNaN(Number(raw))) {
    return { type: 'number', value: Number(raw) }
  }

  // Preserve as string (important for matrícula, campus names, etc.)
  return { type: 'string', value: raw ?? '' }
}
