import { describe, expect, it } from 'vitest'

import type { Column } from '@/components/ui/data-table'

import { columnsToExportColumns, columnToExportColumn } from '../column-helper'

// ---------------------------------------------------------------------------
// columnToExportColumn()
// ---------------------------------------------------------------------------
describe('columnToExportColumn', () => {
  it('should return null for action column (Ações)', () => {
    const col = { header: 'Ações' } as Column<unknown>
    expect(columnToExportColumn(col)).toBeNull()
  })

  it('should return null for action column (Ação)', () => {
    const col = { header: 'Ação' } as Column<unknown>
    expect(columnToExportColumn(col)).toBeNull()
  })

  it('should use exportAccessor when provided', () => {
    const accessorFn = (row: { nome: string }) => row.nome.toUpperCase()
    const col = {
      exportAccessor: accessorFn,
      header: 'Nome',
    } as Column<{ nome: string }>
    const result = columnToExportColumn(col)
    expect(result?.header).toBe('Nome')
    expect(result?.accessor({ nome: 'joão' })).toBe('JOÃO')
  })

  it('should resolve accessorKey by dot-notation', () => {
    const col = {
      accessorKey: 'curso.nome',
      header: 'Curso',
    } as Column<{ curso: { nome: string } }>
    const result = columnToExportColumn(col)
    expect(result?.header).toBe('Curso')
    expect(result?.accessor({ curso: { nome: 'TADS' } })).toBe('TADS')
  })

  it('should return empty string for undefined nested value', () => {
    const col = {
      accessorKey: 'curso.nome',
      header: 'Curso',
    } as Column<{ curso?: { nome: string } }>
    const result = columnToExportColumn(col)
    expect(result?.accessor({})).toBe('')
  })

  it('should append "(%)" for percentage format', () => {
    const col = {
      accessorKey: 'percentual',
      exportFormat: 'percentage' as const,
      header: 'Rendimento',
    } as Column<{ percentual: number }>
    const result = columnToExportColumn(col)
    expect(result?.header).toBe('Rendimento (%)')
  })

  it('should NOT append "(%)" when the header already contains "%"', () => {
    const col = {
      accessorKey: 'percentualFaltas',
      exportFormat: 'percentage' as const,
      header: '% Total',
    } as Column<{ percentualFaltas: number }>
    const result = columnToExportColumn(col)
    expect(result?.header).toBe('% Total')
  })

  it('should NOT append "(%)" when the header contains "%" in the middle', () => {
    const col = {
      accessorKey: 'mediaPercentual',
      exportFormat: 'percentage' as const,
      header: 'Média % Período',
    } as Column<{ mediaPercentual: number }>
    const result = columnToExportColumn(col)
    expect(result?.header).toBe('Média % Período')
  })

  it('should return numeric values as-is', () => {
    const col = {
      accessorKey: 'media',
      header: 'Média',
    } as Column<{ media: number }>
    const result = columnToExportColumn(col)
    expect(result?.accessor({ media: 8.5 })).toBe(8.5)
  })
})

// ---------------------------------------------------------------------------
// columnsToExportColumns()
// ---------------------------------------------------------------------------
describe('columnsToExportColumns', () => {
  it('should filter out action columns and keep data columns', () => {
    const columns = [
      { accessorKey: 'nome', header: 'Nome' },
      { header: 'Ações' },
      { accessorKey: 'curso.nome', header: 'Curso' },
    ] as Column<unknown>[]
    const result = columnsToExportColumns(columns)
    expect(result).toHaveLength(2)
    expect(result[0].header).toBe('Nome')
    expect(result[1].header).toBe('Curso')
  })

  it('should return empty array when all columns are action columns', () => {
    const columns = [{ header: 'Ações' }, { header: 'Ação' }] as Column<unknown>[]
    expect(columnsToExportColumns(columns)).toHaveLength(0)
  })

  it('should return empty array for empty input', () => {
    expect(columnsToExportColumns([])).toHaveLength(0)
  })
})
