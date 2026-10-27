import { describe, expect, it } from 'vitest'

import type { ApiCursoDTO, ApiEstudanteDTO } from '@/types/api'

import {
  cn,
  countUniqueCursos,
  flattenStudentVinculos,
  formatDate,
  formatDays,
  formatNumber,
  formatNumberOrString,
  formatPercent,
  formatPercentValue,
  getStatusTone,
  isStatusConcluido,
  studentHasCourse,
} from '../utils'

// ---------------------------------------------------------------------------
// cn()
// ---------------------------------------------------------------------------
describe('cn', () => {
  it('should merge Tailwind classes correctly', () => {
    expect(cn('px-4', 'py-2')).toBe('px-4 py-2')
  })

  it('should handle conflicting classes (later wins)', () => {
    expect(cn('px-4', 'px-6')).toBe('px-6')
  })

  it('should handle conditional classes', () => {
    expect(cn('base', 'visible')).toBe('base visible')
  })

  it('should return empty string for no args', () => {
    expect(cn()).toBe('')
  })
})

// ---------------------------------------------------------------------------
// formatDate()
// ---------------------------------------------------------------------------
describe('formatDate', () => {
  it('should format a date to Brazilian locale (DD/MM/YYYY)', () => {
    const date = new Date(2024, 0, 5) // Jan 5, 2024
    expect(formatDate(date)).toBe('05/01/2024')
  })

  it('should format December date correctly', () => {
    const date = new Date(2024, 11, 25) // Dec 25, 2024
    expect(formatDate(date)).toBe('25/12/2024')
  })
})

// ---------------------------------------------------------------------------
// formatDays()
// ---------------------------------------------------------------------------
describe('formatDays', () => {
  it('should return "Hoje" for 0 days', () => {
    expect(formatDays(0)).toBe('Hoje')
  })

  it('should return "Hoje" for negative days', () => {
    expect(formatDays(-5)).toBe('Hoje')
  })

  it('should return custom zero text', () => {
    expect(formatDays(0, '0 dias')).toBe('0 dias')
  })

  it('should return "1 dia" for exactly 1 day', () => {
    expect(formatDays(1)).toBe('1 dia')
  })

  it('should return plural for less than 30 days', () => {
    expect(formatDays(15)).toBe('15 dias')
  })

  it('should return "1 mês" for exactly 30 days', () => {
    expect(formatDays(30)).toBe('1 mês')
  })

  it('should return plural months', () => {
    expect(formatDays(60)).toBe('2 meses')
  })

  it('should return months and days combined', () => {
    expect(formatDays(45)).toBe('1 mês e 15 dias')
  })

  it('should return plural months and plural days', () => {
    expect(formatDays(75)).toBe('2 meses e 15 dias')
  })
})

// ---------------------------------------------------------------------------
// formatNumber()
// ---------------------------------------------------------------------------
describe('formatNumber', () => {
  it('should format number with pt-BR locale', () => {
    expect(formatNumber(1500)).toBe('1.500')
  })

  it('should format large numbers', () => {
    expect(formatNumber(23000)).toBe('23.000')
  })

  it('should format zero', () => {
    expect(formatNumber(0)).toBe('0')
  })
})

// ---------------------------------------------------------------------------
// formatPercent()
// ---------------------------------------------------------------------------
describe('formatPercent', () => {
  it('should calculate percentage correctly', () => {
    expect(formatPercent(350, 1000)).toBe('35%')
  })

  it('should return "0%" when total is zero (division by zero safe)', () => {
    expect(formatPercent(50, 0)).toBe('0%')
  })

  it('should handle decimals correctly', () => {
    expect(formatPercent(70, 10000, 1)).toBe('0,7%')
  })
})

// ---------------------------------------------------------------------------
// formatPercentValue()
// ---------------------------------------------------------------------------
describe('formatPercentValue', () => {
  it('should append the % sign and use comma as decimal separator', () => {
    expect(formatPercentValue(35)).toBe('35%')
    expect(formatPercentValue(45.48, 1)).toBe('45,5%')
    expect(formatPercentValue(0.7, 1)).toBe('0,7%')
  })

  it('should strip trailing zeros', () => {
    expect(formatPercentValue(35, 1)).toBe('35%')
    expect(formatPercentValue(100, 1)).toBe('100%')
  })

  it('should handle zero', () => {
    expect(formatPercentValue(0)).toBe('0%')
  })

  it('should round to the requested number of decimal places', () => {
    expect(formatPercentValue(33.333, 2)).toBe('33,33%')
    expect(formatPercentValue(12.3456, 3)).toBe('12,346%')
    expect(formatPercentValue(0.004, 2)).toBe('0%')
  })

  it('should round up and strip the zeros when reaching a whole number', () => {
    expect(formatPercentValue(99.999, 2)).toBe('100%')
    expect(formatPercentValue(0.999, 1)).toBe('1%')
    expect(formatPercentValue(1.0001, 3)).toBe('1%')
  })

  it('should support values above 100 and negative values (no clamping)', () => {
    expect(formatPercentValue(1000, 0)).toBe('1000%')
    expect(formatPercentValue(123.456, 1)).toBe('123,5%')
    expect(formatPercentValue(-5, 0)).toBe('-5%')
  })
})

// ---------------------------------------------------------------------------
// countUniqueCursos()
// ---------------------------------------------------------------------------
describe('countUniqueCursos', () => {
  it('should count the same course with different matrizes only once', () => {
    const cursos = [
      { matrizVinculo: 12424, nome: 'Direito' },
      { matrizVinculo: 13000, nome: 'Direito' },
      { matrizVinculo: 12424, nome: 'Engenharia de Software' },
    ] as ApiCursoDTO[]

    expect(countUniqueCursos(cursos)).toBe(2)
  })

  it('should ignore case and surrounding whitespace when comparing names', () => {
    const cursos = [
      { matrizVinculo: 1, nome: 'Direito' },
      { matrizVinculo: 2, nome: ' direito ' },
    ] as ApiCursoDTO[]

    expect(countUniqueCursos(cursos)).toBe(1)
  })

  it('should return 0 for an empty list', () => {
    expect(countUniqueCursos([])).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// flattenStudentVinculos()
// ---------------------------------------------------------------------------
describe('flattenStudentVinculos', () => {
  it('should flatten one student with multiple matriculas into multiple rows', () => {
    const students = [
      {
        id: '1',
        matriculas: [
          { curso: { nome: 'Curso A' }, id: 'm1' },
          { curso: { nome: 'Curso B' }, id: 'm2' },
        ],
      },
    ] as unknown as ApiEstudanteDTO[]

    const result = flattenStudentVinculos(students)
    expect(result).toHaveLength(2)
    expect(result[0].rowKey).toBe('1-m1')
    expect(result[1].rowKey).toBe('1-m2')
  })

  it('should skip students without matriculas', () => {
    const students = [
      { id: '1', matriculas: [] },
      { id: '2', matriculas: [{ curso: { nome: 'Curso A' }, id: 'm1' }] },
    ] as unknown as ApiEstudanteDTO[]

    const result = flattenStudentVinculos(students)
    expect(result).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// formatNumberOrString()
// ---------------------------------------------------------------------------
describe('formatNumberOrString', () => {
  it('should format numbers with pt-BR locale', () => {
    expect(formatNumberOrString(1500)).toBe('1.500')
    expect(formatNumberOrString(75.5)).toBe('75,5')
  })

  it('should return strings unchanged', () => {
    expect(formatNumberOrString('2024-1')).toBe('2024-1')
    expect(formatNumberOrString('')).toBe('')
  })
})

// ---------------------------------------------------------------------------
// isStatusConcluido() / getStatusTone()
// ---------------------------------------------------------------------------
describe('isStatusConcluido', () => {
  it('should accept concluded, approved, fulfilled and dismissed texts', () => {
    expect(isStatusConcluido('Concluído')).toBe(true)
    expect(isStatusConcluido('Aprovado por Nota')).toBe(true)
    expect(isStatusConcluido('Atividade cumprida')).toBe(true)
    expect(isStatusConcluido('Dispensado')).toBe(true)
  })

  it('should be case and accent insensitive', () => {
    expect(isStatusConcluido('CONCLUIDO')).toBe(true)
    expect(isStatusConcluido('aprovada')).toBe(true)
    expect(isStatusConcluido('  Cumprida  ')).toBe(true)
  })

  it('should reject pending, in-progress, empty and null values', () => {
    expect(isStatusConcluido('Em curso')).toBe(false)
    expect(isStatusConcluido('Não iniciado')).toBe(false)
    expect(isStatusConcluido('')).toBe(false)
    expect(isStatusConcluido(null)).toBe(false)
    expect(isStatusConcluido(undefined)).toBe(false)
  })
})

describe('getStatusTone', () => {
  it('should classify concluded texts as concluido', () => {
    expect(getStatusTone('Aprovado por Nota')).toBe('concluido')
  })

  it('should classify in-progress texts as emAndamento', () => {
    expect(getStatusTone('Em curso')).toBe('emAndamento')
    expect(getStatusTone('Em andamento')).toBe('emAndamento')
  })

  it('should classify unknown and empty texts as neutro', () => {
    expect(getStatusTone('Não iniciado')).toBe('neutro')
    expect(getStatusTone('')).toBe('neutro')
    expect(getStatusTone(null)).toBe('neutro')
  })
})

// ---------------------------------------------------------------------------
// studentHasCourse()
// ---------------------------------------------------------------------------
describe('studentHasCourse', () => {
  it('should return true when courseName is "all"', () => {
    const student = { id: '1', matriculas: [] } as unknown as ApiEstudanteDTO
    expect(studentHasCourse(student, 'all')).toBe(true)
  })

  it('should return true when a matrícula matches the course name', () => {
    const student = {
      id: '1',
      matriculas: [{ curso: { nome: 'Engenharia de Software' } }],
    } as unknown as ApiEstudanteDTO
    expect(studentHasCourse(student, 'Engenharia de Software')).toBe(true)
  })

  it('should return false when no matrícula matches', () => {
    const student = {
      id: '1',
      matriculas: [{ curso: { nome: 'Direito' } }],
    } as unknown as ApiEstudanteDTO
    expect(studentHasCourse(student, 'Engenharia')).toBe(false)
  })

  it('should return false for a student without matrículas', () => {
    const student = { id: '1', matriculas: [] } as unknown as ApiEstudanteDTO
    expect(studentHasCourse(student, 'Direito')).toBe(false)
  })
})
