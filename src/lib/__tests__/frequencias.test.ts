import { describe, expect, it } from 'vitest'

import type { ApiFrequenciaDTO } from '@/types/api'

import {
  countReprovadoPorFalta,
  countReprovadoPorFaltaPorChave,
  FAIXAS_FALTAS,
  FALTAS_LIMIT_PERCENT,
  getDisciplinasPorCurso,
  getProfessoresPorCurso,
  getSituacoesUC,
  getTurmasPorCurso,
  getValoresDistintosPorCurso,
  isReprovadoPorFalta,
  percentualEmFaixaFaltas,
} from '../frequencias'

// ---------------------------------------------------------------------------
// FALTAS_LIMIT_PERCENT
// ---------------------------------------------------------------------------
describe('FALTAS_LIMIT_PERCENT', () => {
  it('should be 25%', () => {
    expect(FALTAS_LIMIT_PERCENT).toBe(25)
  })
})

// ---------------------------------------------------------------------------
// isReprovadoPorFalta()
// ---------------------------------------------------------------------------
describe('isReprovadoPorFalta', () => {
  it('should NOT reprove at exactly 25% (25% exato não reprova)', () => {
    expect(isReprovadoPorFalta(25)).toBe(false)
  })

  it('should reprove above 25% (strict)', () => {
    expect(isReprovadoPorFalta(25.01)).toBe(true)
    expect(isReprovadoPorFalta(26)).toBe(true)
    expect(isReprovadoPorFalta(30)).toBe(true)
    expect(isReprovadoPorFalta(100)).toBe(true)
  })

  it('should NOT reprove below 25%', () => {
    expect(isReprovadoPorFalta(0)).toBe(false)
    expect(isReprovadoPorFalta(10)).toBe(false)
    expect(isReprovadoPorFalta(24.9)).toBe(false)
    expect(isReprovadoPorFalta(24.999)).toBe(false)
  })

  it('should NOT reprove for zero', () => {
    expect(isReprovadoPorFalta(0)).toBe(false)
  })

  it('should NOT reprove for negative/invalid values (defensive)', () => {
    expect(isReprovadoPorFalta(-1)).toBe(false)
    expect(isReprovadoPorFalta(-25)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// countReprovadoPorFalta()
// ---------------------------------------------------------------------------
describe('countReprovadoPorFalta', () => {
  it('should count registros (disciplinas) reprovadas por falta', () => {
    const frequencias = [
      { percentualFaltasTotal: 10 },
      { percentualFaltasTotal: 25 },
      { percentualFaltasTotal: 25.01 },
      { percentualFaltasTotal: 40 },
    ] as ApiFrequenciaDTO[]

    expect(countReprovadoPorFalta(frequencias)).toBe(2)
  })

  it('should return 0 for empty list or no reprovações', () => {
    expect(countReprovadoPorFalta([])).toBe(0)
    expect(countReprovadoPorFalta([{ percentualFaltasTotal: 25 }] as ApiFrequenciaDTO[])).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// countReprovadoPorFaltaPorChave()
// ---------------------------------------------------------------------------
describe('countReprovadoPorFaltaPorChave', () => {
  it('should group reprovações by the given key', () => {
    const frequencias = [
      { classe: 'A', percentualFaltasTotal: 10 },
      { classe: 'A', percentualFaltasTotal: 30 },
      { classe: 'A', percentualFaltasTotal: 40 },
      { classe: 'B', percentualFaltasTotal: 20 },
      { classe: 'B', percentualFaltasTotal: 26 },
    ] as ApiFrequenciaDTO[]

    // `classe` é null-ável no contrato — coalesce para '' na chave de agrupamento
    const result = countReprovadoPorFaltaPorChave(frequencias, (f) => f.classe ?? '')

    expect(result.get('A')).toBe(2)
    expect(result.get('B')).toBe(1)
    expect(result.get('C')).toBeUndefined()
  })

  it('should return an empty map when there are no reprovações', () => {
    const frequencias = [
      { classe: 'A', percentualFaltasTotal: 10 },
      { classe: 'A', percentualFaltasTotal: 25 },
    ] as ApiFrequenciaDTO[]

    // `classe` é null-ável no contrato — coalesce para '' na chave de agrupamento
    const result = countReprovadoPorFaltaPorChave(frequencias, (f) => f.classe ?? '')

    expect(result.size).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// getDisciplinasPorCurso()
// ---------------------------------------------------------------------------
describe('getDisciplinasPorCurso', () => {
  it('should return distinct disciplinas of a course', () => {
    const frequencias = [
      { cursoId: 'c1', unidadeCurricular: 'Matemática' },
      { cursoId: 'c1', unidadeCurricular: 'Matemática' },
      { cursoId: 'c1', unidadeCurricular: 'Português' },
      { cursoId: 'c2', unidadeCurricular: 'Biologia' },
    ] as ApiFrequenciaDTO[]

    expect([...getDisciplinasPorCurso(frequencias, 'c1')].sort()).toEqual([
      'Matemática',
      'Português',
    ])
    expect([...getDisciplinasPorCurso(frequencias, 'c2')]).toEqual(['Biologia'])
  })

  it('should return an empty set for a course without records', () => {
    const frequencias = [{ cursoId: 'c1', unidadeCurricular: 'Matemática' }] as ApiFrequenciaDTO[]
    expect(getDisciplinasPorCurso(frequencias, 'c2').size).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// getValoresDistintosPorCurso() / getTurmasPorCurso() / getProfessoresPorCurso()
// ---------------------------------------------------------------------------
describe('getValoresDistintosPorCurso', () => {
  const frequencias = [
    { classe: 'A1', cursoId: 'c1', professor: 'Prof. Ana', unidadeCurricular: 'Matemática' },
    { classe: 'A1', cursoId: 'c1', professor: 'Prof. Ana', unidadeCurricular: 'Matemática' },
    { classe: 'B2', cursoId: 'c1', professor: 'Prof. Bruno', unidadeCurricular: 'Português' },
    { classe: 'C3', cursoId: 'c2', professor: 'Prof. Carla', unidadeCurricular: 'Biologia' },
  ] as ApiFrequenciaDTO[]

  it('should return distinct turmas of a course', () => {
    expect([...getTurmasPorCurso(frequencias, 'c1')].sort()).toEqual(['A1', 'B2'])
    expect([...getTurmasPorCurso(frequencias, 'c2')]).toEqual(['C3'])
  })

  it('should return distinct professores of a course', () => {
    expect([...getProfessoresPorCurso(frequencias, 'c1')].sort()).toEqual([
      'Prof. Ana',
      'Prof. Bruno',
    ])
    expect([...getProfessoresPorCurso(frequencias, 'c2')]).toEqual(['Prof. Carla'])
  })

  it('should work generically for any campo (unidadeCurricular)', () => {
    expect([...getValoresDistintosPorCurso(frequencias, 'c1', 'unidadeCurricular')].sort()).toEqual(
      ['Matemática', 'Português'],
    )
  })

  it('should return empty sets for a course without records', () => {
    expect(getTurmasPorCurso(frequencias, 'c9').size).toBe(0)
    expect(getProfessoresPorCurso(frequencias, 'c9').size).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// getSituacoesUC()
// ---------------------------------------------------------------------------
describe('getSituacoesUC', () => {
  it('should return distinct situação UC values', () => {
    const frequencias = [
      { situacaoUC: 'Em curso' },
      { situacaoUC: 'Em curso' },
      { situacaoUC: 'Reprovado por Frequência' },
      { situacaoUC: 'Aprovado por Nota' },
    ] as ApiFrequenciaDTO[]

    expect([...getSituacoesUC(frequencias)].sort()).toEqual([
      'Aprovado por Nota',
      'Em curso',
      'Reprovado por Frequência',
    ])
  })

  it('should return an empty set for no records', () => {
    expect(getSituacoesUC([]).size).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// FAIXAS_FALTAS / percentualEmFaixaFaltas()
// ---------------------------------------------------------------------------
describe('FAIXAS_FALTAS', () => {
  it('should have 6 faixas covering 0% até o limite (inclusive) e a faixa aberta acima', () => {
    expect(FAIXAS_FALTAS).toHaveLength(6)
    expect(FAIXAS_FALTAS[0]).toMatchObject({ label: 'Ótima (0–5%)', max: 5, min: 0 })
    expect(FAIXAS_FALTAS[5].max).toBe(Number.POSITIVE_INFINITY)
  })

  it('should include 25% exato na faixa 21–25 (não reprovado)', () => {
    expect(percentualEmFaixaFaltas(25, getFaixa(20))).toBe(true)
  })

  it('should NOT include 25% na faixa aberta "Acima de 25"', () => {
    const faixa = getFaixa(FALTAS_LIMIT_PERCENT)
    expect(percentualEmFaixaFaltas(25, faixa)).toBe(false)
    expect(percentualEmFaixaFaltas(25.01, faixa)).toBe(true)
    expect(percentualEmFaixaFaltas(30, faixa)).toBe(true)
  })
})

/**
 * Busca a faixa pelo limite inferior (`min`). Cada faixa tem um `min` distinto:
 * 0 (0–5), 5 (6–10), 10 (11–15), 15 (16–20), 20 (21–25) e 25 (acima de 25).
 */
function getFaixa(min: number) {
  const faixa = FAIXAS_FALTAS.find((f) => f.min === min)
  if (!faixa) throw new Error(`Faixa não encontrada para min ${min}`)
  return faixa
}

describe('percentualEmFaixaFaltas', () => {
  it('should include both limits of a closed range (0–5)', () => {
    const faixa = getFaixa(0)
    expect(percentualEmFaixaFaltas(0, faixa)).toBe(true)
    expect(percentualEmFaixaFaltas(5, faixa)).toBe(true)
    expect(percentualEmFaixaFaltas(5.01, faixa)).toBe(false)
  })

  it('should not overlap ranges (6–10 vs 11–15)', () => {
    expect(percentualEmFaixaFaltas(10, getFaixa(5))).toBe(true)
    expect(percentualEmFaixaFaltas(10, getFaixa(10))).toBe(false)
    expect(percentualEmFaixaFaltas(11, getFaixa(5))).toBe(false)
    expect(percentualEmFaixaFaltas(11, getFaixa(10))).toBe(true)
  })

  it('should keep faixas contínuas sem lacunas (ex.: 5.5 cai em 6–10)', () => {
    expect(percentualEmFaixaFaltas(5.5, getFaixa(5))).toBe(true)
    expect(percentualEmFaixaFaltas(5.5, getFaixa(0))).toBe(false)
    expect(percentualEmFaixaFaltas(10.5, getFaixa(10))).toBe(true)
    expect(percentualEmFaixaFaltas(10.5, getFaixa(5))).toBe(false)
  })

  it('should cover the whole spectrum without gaps', () => {
    for (const pct of [0, 3, 5.5, 10, 12, 15, 17, 20, 22, 24.9, 25, 25.01, 26, 40, 100]) {
      const count = FAIXAS_FALTAS.filter((f) => percentualEmFaixaFaltas(pct, f)).length
      expect(count, `percentual ${pct} deve pertencer a exatamente uma faixa`).toBe(1)
    }
  })
})
