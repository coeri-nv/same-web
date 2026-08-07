import { describe, expect, it } from 'vitest'

import type { ExportColumn } from '../types'

import { calculateColumnWidths, formatDate, resolveCellValue } from '../xlsx-service'

// ---------------------------------------------------------------------------
// formatDate()
// ---------------------------------------------------------------------------
describe('formatDate', () => {
  it('should return empty string for null', () => {
    expect(formatDate(null)).toBe('')
  })

  it('should return empty string for undefined', () => {
    expect(formatDate(undefined)).toBe('')
  })

  it('should format a Date object to Brazilian locale (UTC)', () => {
    // Using UTC to avoid timezone issues in CI
    const date = new Date(Date.UTC(2024, 0, 5)) // Jan 5, 2024 UTC
    expect(formatDate(date)).toBe('05/01/2024')
  })

  it('should format ISO date string (YYYY-MM-DD)', () => {
    expect(formatDate('2024-02-05')).toBe('05/02/2024')
  })

  it('should format ISO date with T time', () => {
    expect(formatDate('2024-03-10T14:30:00')).toBe('10/03/2024')
  })

  it('should format ISO date with space time', () => {
    expect(formatDate('2024-04-15 10:45:00')).toBe('15/04/2024')
  })

  it('should return original string for invalid date', () => {
    expect(formatDate('não é uma data')).toBe('não é uma data')
  })

  it('should return empty string for empty string', () => {
    expect(formatDate('')).toBe('')
  })
})

// ---------------------------------------------------------------------------
// calculateColumnWidths()
// ---------------------------------------------------------------------------
describe('calculateColumnWidths', () => {
  it('should return correct number of widths', () => {
    const columns: ExportColumn<{ nome: string }>[] = [{ accessor: (r) => r.nome, header: 'Nome' }]
    const data = [{ nome: 'João' }]
    expect(calculateColumnWidths(columns, data)).toHaveLength(1)
  })

  it('should use header length when it is larger than data', () => {
    const columns: ExportColumn<{ v: string }>[] = [
      { accessor: (r) => r.v, header: 'Nome Completo' }, // 13 chars
    ]
    const data = [{ v: 'João' }] // 4 chars → width = max(13,4) + 3 = 16
    const widths = calculateColumnWidths(columns, data)
    expect(widths[0]).toBe(16)
  })

  it('should use data length when it is larger than header', () => {
    const columns: ExportColumn<{ v: string }>[] = [
      { accessor: (r) => r.v, header: 'Nome' }, // 4 chars
    ]
    const data = [{ v: 'João da Silva Santos' }] // 20 chars → width = max(4,20) + 3 = 23
    const widths = calculateColumnWidths(columns, data)
    expect(widths[0]).toBe(23)
  })

  it('should not go below minimum width (10)', () => {
    const columns: ExportColumn<{ v: string }>[] = [
      { accessor: (r) => r.v, header: 'A' }, // 1 char
    ]
    const data = [{ v: 'B' }] // 1 char → width would be max(1,1)+3 = 4, but min is 10
    const widths = calculateColumnWidths(columns, data)
    expect(widths[0]).toBe(10)
  })

  it('should not exceed maximum width (60)', () => {
    const columns: ExportColumn<{ v: string }>[] = [
      { accessor: (r) => r.v, header: 'H' }, // 1 char
    ]
    const longStr = 'A'.repeat(100) // 100 chars → width would be max(1,100)+3 = 103, but max is 60
    const data = [{ v: longStr }]
    const widths = calculateColumnWidths(columns, data)
    expect(widths[0]).toBe(60)
  })

  it('should handle empty data array', () => {
    const columns: ExportColumn<{ v: string }>[] = [{ accessor: (r) => r.v, header: 'Nome' }]
    const widths = calculateColumnWidths(columns, [])
    expect(widths[0]).toBe(10) // min width
  })

  it('should handle multiple columns', () => {
    const columns: ExportColumn<{ a: string; b: string }>[] = [
      { accessor: (r) => r.a, header: 'Coluna A' },
      { accessor: (r) => r.b, header: 'Coluna B' },
    ]
    const data = [{ a: 'João', b: 'Maria' }]
    const widths = calculateColumnWidths(columns, data)
    expect(widths).toHaveLength(2)
    expect(widths[0]).toBeGreaterThanOrEqual(10)
    expect(widths[1]).toBeGreaterThanOrEqual(10)
  })
})

// ---------------------------------------------------------------------------
// resolveCellValue()
// ---------------------------------------------------------------------------
describe('resolveCellValue', () => {
  it('should return number for percentage format', () => {
    const col: ExportColumn<{ pct: number }> = {
      accessor: (r) => r.pct,
      format: 'percentage',
      header: 'Rendimento',
    }
    const result = resolveCellValue({ pct: 45.5 }, col)
    expect(result.type).toBe('number')
    expect(result.value).toBe(45.5)
  })

  it('should round percentage values to at most 2 decimal places', () => {
    const col: ExportColumn<{ pct: number }> = {
      accessor: (r) => r.pct,
      format: 'percentage',
      header: 'Rendimento',
    }
    const result = resolveCellValue({ pct: 45.543 }, col)
    expect(result.type).toBe('number')
    expect(result.value).toBe(45.54)
  })

  it('should return a real Excel date (UTC midnight) for date type', () => {
    const col: ExportColumn<{ data: string }> = {
      accessor: (r) => r.data,
      header: 'Data',
      type: 'date',
    }
    const result = resolveCellValue({ data: '2024-02-05' }, col)
    expect(result.type).toBe('date')
    expect(result.value).toBeInstanceOf(Date)
    expect((result.value as Date).toISOString().startsWith('2024-02-05')).toBe(true)
  })

  it('should handle a Date instance accessor for date type', () => {
    const col: ExportColumn<{ data: Date }> = {
      accessor: (r) => r.data,
      header: 'Data',
      type: 'date',
    }
    const result = resolveCellValue({ data: new Date(Date.UTC(2024, 1, 5)) }, col)
    expect(result.type).toBe('date')
    expect((result.value as Date).toISOString().startsWith('2024-02-05')).toBe(true)
  })

  it('should export ISO datetime as a date-only Excel date', () => {
    const col: ExportColumn<{ data: string }> = {
      accessor: (r) => r.data,
      header: 'Data',
      type: 'date',
    }
    const result = resolveCellValue({ data: '2024-03-10T14:30:00' }, col)
    expect(result.type).toBe('date')
    expect((result.value as Date).toISOString().startsWith('2024-03-10')).toBe(true)
  })

  it('should fall back to the original text for unparseable dates', () => {
    const col: ExportColumn<{ data: string }> = {
      accessor: (r) => r.data,
      header: 'Data',
      type: 'date',
    }
    const result = resolveCellValue({ data: 'não é uma data' }, col)
    expect(result.type).toBe('string')
    expect(result.value).toBe('não é uma data')
  })

  it('should keep blank values blank instead of 0 in number columns', () => {
    const col: ExportColumn<{ v: string }> = {
      accessor: (r) => r.v,
      header: 'Valor',
      type: 'number',
    }
    const result = resolveCellValue({ v: '' }, col)
    expect(result.type).toBe('string')
    expect(result.value).toBe('')
  })

  it('should keep blank values blank instead of 0 in percentage columns', () => {
    const col: ExportColumn<{ pct: string }> = {
      accessor: (r) => r.pct,
      format: 'percentage',
      header: 'Pct',
    }
    const result = resolveCellValue({ pct: '' }, col)
    expect(result.type).toBe('string')
    expect(result.value).toBe('')
  })

  it('should return number for number type', () => {
    const col: ExportColumn<{ media: number }> = {
      accessor: (r) => r.media,
      header: 'Média',
      type: 'number',
    }
    const result = resolveCellValue({ media: 8.5 }, col)
    expect(result.type).toBe('number')
    expect(result.value).toBe(8.5)
  })

  it('should return string when no type specified and value is string', () => {
    const col: ExportColumn<{ nome: string }> = {
      accessor: (r) => r.nome,
      header: 'Nome',
    }
    const result = resolveCellValue({ nome: 'João' }, col)
    expect(result.type).toBe('string')
    expect(result.value).toBe('João')
  })

  it('should return empty string for null value', () => {
    const col: ExportColumn<{ nome: null | string }> = {
      accessor: (r) => r.nome,
      header: 'Nome',
    }
    const result = resolveCellValue({ nome: null }, col)
    expect(result.type).toBe('string')
    expect(result.value).toBe('')
  })

  it('should return empty string for undefined value', () => {
    const col: ExportColumn<{ nome: string | undefined }> = {
      accessor: () => undefined,
      header: 'Nome',
    }
    const result = resolveCellValue({} as { nome: string }, col)
    expect(result.type).toBe('string')
    expect(result.value).toBe('')
  })
})
