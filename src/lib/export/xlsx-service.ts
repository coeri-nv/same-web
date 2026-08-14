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
      // Dates are exported as dd/mm/yyyy (10 chars)
      const len = value instanceof Date ? 10 : String(value).length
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
      // Dates are written as Excel serial numbers (see toExcelSerial)
      rowValues[`col_${idx}`] = value instanceof Date ? toExcelSerial(value) : value
    }
    worksheet.addRow(rowValues)
  }

  // --- AutoFilter on the header row ---
  if (columns.length > 0) {
    const lastColLetter = columnLetter(columns.length)
    const range = `A1:${lastColLetter}${data.length + 1}`
    worksheet.autoFilter = range
  }

  // --- Apply cell formats ---
  // 'string': text format ('@') preserves leading zeros (matrículas, códigos).
  // 'date': dd/mm/yyyy — dates are stored as Excel serial numbers, so Excel
  // sorts and filters them as real dates.
  // Numeric columns keep the raw value with no display formatting. Percentage
  // columns are rounded to 2 decimals (ex.: 45.543 → 45.54) and no "%" symbol
  // is added (the header receives the " (%)" suffix via column-helper).
  if (data.length > 0) {
    for (let idx = 0; idx < columns.length; idx++) {
      const col = columns[idx]
      const numFmt = col.type === 'date' ? 'dd/mm/yyyy' : col.type === 'string' ? '@' : undefined
      if (!numFmt) continue

      const colKey = idx + 1 // ExcelJS column index is 1-based
      for (let rowIdx = 2; rowIdx <= data.length + 1; rowIdx++) {
        const cell = worksheet.getCell(rowIdx, colKey)
        cell.numFmt = numFmt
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
 * - Date columns: converted to a real Excel date (UTC midnight), so the
 *   dd/mm/yyyy format displays the exact calendar day regardless of timezone.
 *   Unparseable values fall back to the original text.
 * - Percentage columns: plain number rounded to 2 decimals (no "%" symbol;
 *   the header already carries the " (%)" suffix).
 * - Number columns: raw number; blank strings stay blank instead of becoming 0.
 */
export function resolveCellValue<T>(
  row: T,
  col: ExportColumn<T>,
): { type: 'date' | 'number' | 'string'; value: Date | number | string } {
  const raw = col.accessor(row)
  const resolvedType = col.type ?? (typeof raw === 'number' ? 'number' : 'string')

  // Blanks (null/undefined/vazio) nunca viram 0 em colunas numéricas:
  // Number('') === 0, então strings vazias são excluídas da coerção.
  const isNumeric = raw != null && String(raw).trim() !== '' && !isNaN(Number(raw))

  // Percentage: exports the plain number com até 2 casas decimais (ex.:
  // 45.543 → 45.54), sem símbolo "%" — o cabeçalho recebe o sufixo " (%)".
  if (col.format === 'percentage' && isNumeric) {
    return { type: 'number', value: Number(Number(raw).toFixed(2)) }
  }

  if (resolvedType === 'date') {
    const date = toExcelDateValue(raw)
    if (date) return { type: 'date', value: date }
    // Valor não-parseável: preserva o texto original
    return { type: 'string', value: raw == null ? '' : formatDate(raw) }
  }

  if (resolvedType === 'number' && isNumeric) {
    return { type: 'number', value: Number(raw) }
  }

  // Preserve as string (important for matrícula, campus names, etc.)
  return { type: 'string', value: raw == null ? '' : String(raw) }
}

/**
 * Converts a 1-based column index to Excel column letters (1 → A, 26 → Z,
 * 27 → AA, ...). Used for the AutoFilter range — supports more than 26 columns.
 */
function columnLetter(index: number): string {
  let n = index
  let letters = ''
  while (n > 0) {
    const remainder = (n - 1) % 26
    letters = String.fromCharCode(65 + remainder) + letters
    n = Math.floor((n - 1) / 26)
  }
  return letters
}

/**
 * Converts a raw cell value into a real Excel date: a Date at UTC midnight, so
 * the dd/mm/yyyy format shows exactly the intended calendar day no matter the
 * machine timezone. Accepts Date instances and ISO strings (date-only or with
 * time); other formats return null so the original text is preserved.
 */
function toExcelDateValue(raw: Date | null | number | string | undefined): Date | null {
  if (!raw) return null

  if (raw instanceof Date && !isNaN(raw.getTime())) {
    // Normaliza para meia-noite UTC usando os componentes UTC — preserva o dia
    // do calendário de datas criadas como meia-noite UTC (ex.: 'YYYY-MM-DD') e
    // também de meia-noite/meio-dia locais em fusos negativos (ex.: Brasil).
    return new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate()))
  }

  const str = String(raw).trim()

  // Data apenas (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [year, month, day] = str.split('-').map(Number)
    return new Date(Date.UTC(year, month - 1, day))
  }

  // Data com hora (YYYY-MM-DD[T ]HH:mm...) — usa apenas a parte da data
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(str)) {
    const [datePart] = str.split(/[T ]/)
    const [year, month, day] = datePart.split('-').map(Number)
    return new Date(Date.UTC(year, month - 1, day))
  }

  // Sem parse genérico: formatos não-ISO (ex.: "DD/MM/YYYY") são interpretados
  // de forma diferente entre engines (Safari lê como MM/DD) — retorna null e o
  // valor original é preservado como texto (fallback no resolveCellValue).
  return null
}

/**
 * Excel stores dates as serial numbers: days since 1899-12-30. Converting to
 * serial explicitly keeps the export deterministic (no ExcelJS timezone
 * handling involved) — dates at UTC midnight become clean integers.
 */
function toExcelSerial(date: Date): number {
  const MS_PER_DAY = 86_400_000
  const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)
  return (date.getTime() - EXCEL_EPOCH_MS) / MS_PER_DAY
}
