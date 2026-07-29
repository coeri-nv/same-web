import { describe, expect, it } from 'vitest'

import type { CalendarioSemestre } from '@/types'

import {
  advanceSemesters,
  findSemestreByDate,
  isSequentialSemestre,
  isValidSemestre,
  toDateOnly,
} from '../calendario-utils'

// ---------------------------------------------------------------------------
// toDateOnly()
// ---------------------------------------------------------------------------
describe('toDateOnly', () => {
  it('should strip time component from datetime string', () => {
    expect(toDateOnly('2026-03-01T12:00:00')).toBe('2026-03-01')
  })

  it('should return date string unchanged if no T component', () => {
    expect(toDateOnly('2026-03-01')).toBe('2026-03-01')
  })
})

// ---------------------------------------------------------------------------
// isSequentialSemestre()
// ---------------------------------------------------------------------------
describe('isSequentialSemestre', () => {
  it('should return true for 2026/1 → 2026/2', () => {
    expect(isSequentialSemestre('2026/1', '2026/2')).toBe(true)
  })

  it('should return true for 2026/2 → 2027/1', () => {
    expect(isSequentialSemestre('2026/2', '2027/1')).toBe(true)
  })

  it('should return false for 2026/1 → 2027/1 (skip)', () => {
    expect(isSequentialSemestre('2026/1', '2027/1')).toBe(false)
  })

  it('should return false for 2026/2 → 2027/2 (skip)', () => {
    expect(isSequentialSemestre('2026/2', '2027/2')).toBe(false)
  })

  it('should return false for same semester', () => {
    expect(isSequentialSemestre('2026/1', '2026/1')).toBe(false)
  })

  it('should return false for 2026/2 → 2028/1 (skip year)', () => {
    expect(isSequentialSemestre('2026/2', '2028/1')).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// isValidSemestre()
// ---------------------------------------------------------------------------
describe('isValidSemestre', () => {
  const makeSemestre = (dataInicio: string, dataFim: string): CalendarioSemestre =>
    ({ data_fim: dataFim, data_inicio: dataInicio }) as CalendarioSemestre

  it('should return true for semester with 120 days', () => {
    expect(isValidSemestre(makeSemestre('2026-03-01', '2026-06-28'))).toBe(true)
  })

  it('should return true for exactly 30 days', () => {
    expect(isValidSemestre(makeSemestre('2026-03-01', '2026-03-31'))).toBe(true) // 30 dias
  })

  it('should return false for 15 days (too short)', () => {
    expect(isValidSemestre(makeSemestre('2026-03-01', '2026-03-15'))).toBe(false)
  })

  it('should return false for 0 days', () => {
    expect(isValidSemestre(makeSemestre('2026-03-01', '2026-03-01'))).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// findSemestreByDate()
// ---------------------------------------------------------------------------
describe('findSemestreByDate', () => {
  const semestres: CalendarioSemestre[] = [
    { data_fim: '2026-04-30', data_inicio: '2026-02-01', id: '1', nome: '2026/1' },
    { data_fim: '2026-08-30', data_inicio: '2026-06-01', id: '2', nome: '2026/2' },
  ] as CalendarioSemestre[]

  it('should find semester when date is within its range', () => {
    const date = new Date('2026-03-15T12:00:00')
    const result = findSemestreByDate(date, semestres)
    expect(result?.nome).toBe('2026/1')
  })

  it('should find semester by exact start date', () => {
    const date = new Date('2026-06-01T12:00:00')
    const result = findSemestreByDate(date, semestres)
    expect(result?.nome).toBe('2026/2')
  })

  it('should find semester by exact end date', () => {
    const date = new Date('2026-04-30T12:00:00')
    const result = findSemestreByDate(date, semestres)
    expect(result?.nome).toBe('2026/1')
  })

  it('should return undefined when date is not in any semester and no close gap', () => {
    const date = new Date('2025-01-01T12:00:00')
    const result = findSemestreByDate(date, semestres)
    expect(result).toBeUndefined()
  })

  it('should return undefined for empty array', () => {
    const date = new Date('2026-03-15T12:00:00')
    const result = findSemestreByDate(date, [])
    expect(result).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// advanceSemesters()
// ---------------------------------------------------------------------------
describe('advanceSemesters', () => {
  const semestres: CalendarioSemestre[] = [
    { data_fim: '2026-04-30', data_inicio: '2026-02-01', id: '1', nome: '2026/1' },
    { data_fim: '2026-08-30', data_inicio: '2026-06-01', id: '2', nome: '2026/2' },
    { data_fim: '2027-04-30', data_inicio: '2027-02-01', id: '3', nome: '2027/1' },
    { data_fim: '2027-08-30', data_inicio: '2027-06-01', id: '4', nome: '2027/2' },
  ] as CalendarioSemestre[]

  it('should advance 4 semesters from 2026/1 to end of 2026/2', () => {
    const date = new Date('2026-02-15T12:00:00')
    const result = advanceSemesters(date, semestres, 4)
    expect(result.error).toBeNull()
    // 2026/1 (índice 0) + 4 semestres → targetIndex = 0 + 4 - 1 = 3 → 2027/2
    expect(result.semestreNome).toBe('2027/2')
  })

  it('should advance 1 semester from 2026/1 to 2026/1', () => {
    const date = new Date('2026-02-15T12:00:00')
    const result = advanceSemesters(date, semestres, 1)
    expect(result.error).toBeNull()
    expect(result.semestreNome).toBe('2026/1')
  })

  it('should return error when there are not enough semesters', () => {
    const date = new Date('2027-06-15T12:00:00')
    const result = advanceSemesters(date, semestres, 10)
    expect(result.error).toBe('Calendário não possui semestres suficientes para o prazo do curso')
    expect(result.semestreNome).toBeNull()
  })

  it('should return error when semestres array is empty', () => {
    const date = new Date('2026-02-15T12:00:00')
    const result = advanceSemesters(date, [], 4)
    expect(result.error).toBe('Nenhum semestre cadastrado no calendário')
  })

  it('should return error when date is not in any semester', () => {
    const date = new Date('2025-01-01T12:00:00')
    const result = advanceSemesters(date, semestres, 4)
    expect(result.error).toBe('Semestre de ingresso não encontrado no calendário')
  })
})
