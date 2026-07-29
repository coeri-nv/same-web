import { describe, expect, it } from 'vitest'

import type { ApiEstudanteDTO } from '@/types/api'

import {
  cn,
  flattenStudentVinculos,
  formatDate,
  formatDays,
  formatNumber,
  formatPercent,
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
    expect(formatPercent(350, 1000)).toBe('35')
  })

  it('should return "0" when total is zero (division by zero safe)', () => {
    expect(formatPercent(50, 0)).toBe('0')
  })

  it('should handle decimals correctly', () => {
    expect(formatPercent(70, 10000, 1)).toBe('0.7')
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
