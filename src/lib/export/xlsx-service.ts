import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'

import type { ExportColumn, ExportConfig } from './types'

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

      // Number format for numeric columns
      if (col.type === 'number') {
        for (let rowIdx = 2; rowIdx <= data.length + 1; rowIdx++) {
          const cell = worksheet.getCell(rowIdx, colKey)
          if (typeof cell.value === 'number') {
            cell.numFmt = '#,##0.00'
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
 * Auto-calculates column widths based on header and data content.
 */
function calculateColumnWidths<T>(columns: ExportColumn<T>[], data: T[]): number[] {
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
 * Formats a date string for Excel display.
 * If the value contains time, includes time as well.
 */
function formatDate(value: null | number | string | undefined): string {
  if (!value) return ''
  const str = String(value)
  const date = new Date(str)
  if (isNaN(date.getTime())) return str

  // Check if the original value contains time info
  const hasTime = str.includes(':')
  if (hasTime) {
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  }

  return date.toLocaleDateString('pt-BR')
}

/**
 * Extracts the plain text value from a cell, resolving accessor.
 * For date columns, formats as Brazilian date (with time if present).
 * For percentage columns, returns "35%" string.
 */
function resolveCellValue<T>(
  row: T,
  col: ExportColumn<T>,
): { type: 'date' | 'number' | 'string'; value: number | string } {
  const raw = col.accessor(row)
  const resolvedType = col.type ?? (typeof raw === 'number' ? 'number' : 'string')

  // Percentage format: store literal value (e.g. 34.24) as a number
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
