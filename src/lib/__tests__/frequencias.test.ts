import { describe, expect, it } from 'vitest'

import type { ApiFrequenciaDTO } from '@/types/api'

import {
  countReprovadoPorFalta,
  countReprovadoPorFaltaPorChave,
  FAIXAS_FALTAS,
  FALTAS_LIMIT_PERCENT,
  getClassesPorCurso,
  getDisciplinasPorCurso,
  getFrequenciasCascataCampos,
  getFrequenciasFiltrosCascata,
  getProfessoresPorCurso,
  getSituacoesUC,
  getValoresDistintosPorCurso,
  isReprovadoPorFalta,
  percentualEmFaixaFaltas,
  sanitizeFrequenciasFiltrosCascata,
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
// getValoresDistintosPorCurso() / getClassesPorCurso() / getProfessoresPorCurso()
// ---------------------------------------------------------------------------
describe('getValoresDistintosPorCurso', () => {
  const frequencias = [
    { classe: 'A1', cursoId: 'c1', professor: 'Prof. Ana', unidadeCurricular: 'Matemática' },
    { classe: 'A1', cursoId: 'c1', professor: 'Prof. Ana', unidadeCurricular: 'Matemática' },
    { classe: 'B2', cursoId: 'c1', professor: 'Prof. Bruno', unidadeCurricular: 'Português' },
    { classe: 'C3', cursoId: 'c2', professor: 'Prof. Carla', unidadeCurricular: 'Biologia' },
  ] as ApiFrequenciaDTO[]

  it('should return distinct classes of a course', () => {
    expect([...getClassesPorCurso(frequencias, 'c1')].sort()).toEqual(['A1', 'B2'])
    expect([...getClassesPorCurso(frequencias, 'c2')]).toEqual(['C3'])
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
    expect(getClassesPorCurso(frequencias, 'c9').size).toBe(0)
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
// getFrequenciasCascataCampos()
// ---------------------------------------------------------------------------
describe('getFrequenciasCascataCampos', () => {
  const getPeriodo = (matriculaId: string) => ({ m1: '2024.1' })[matriculaId]
  const campos = getFrequenciasCascataCampos(getPeriodo)

  /** Busca um campo pela chave, lançando erro se não existir. */
  function getCampo(key: string) {
    const campo = campos.find((c) => c.key === key)
    if (!campo) throw new Error(`Campo não encontrado para key ${key}`)
    return campo
  }

  it('should expose the fields in the expected precedence order', () => {
    expect(campos.map((c) => c.key)).toEqual([
      'curso',
      'periodo',
      'disciplina',
      'classe',
      'professor',
      'situacao',
    ])
  })

  it('should extract the field values from a frequência', () => {
    const f = {
      classe: 'A1',
      cursoId: 'c1',
      matriculaId: 'm1',
      professor: 'Prof. Ana',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Matemática',
    } as ApiFrequenciaDTO

    const get = (key: string) => getCampo(key).getValue(f)
    expect(get('curso')).toBe('c1')
    expect(get('periodo')).toBe('2024.1')
    expect(get('disciplina')).toBe('Matemática')
    expect(get('classe')).toBe('A1')
    expect(get('professor')).toBe('Prof. Ana')
    expect(get('situacao')).toBe('Em curso')
  })

  it('should return null for classe null (ignored in classe options)', () => {
    const f = { classe: null, cursoId: 'c1', matriculaId: 'm1' } as ApiFrequenciaDTO
    expect(getCampo('classe').getValue(f)).toBeNull()
  })

  it('should return undefined for a matrícula without período', () => {
    const f = { classe: 'A1', cursoId: 'c1', matriculaId: 'm9' } as ApiFrequenciaDTO
    expect(getCampo('periodo').getValue(f)).toBeUndefined()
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

// ---------------------------------------------------------------------------
// getFrequenciasFiltrosCascata()
// ---------------------------------------------------------------------------
describe('getFrequenciasFiltrosCascata', () => {
  const frequencias = [
    {
      classe: 'A1',
      cursoId: 'c1',
      matriculaId: 'm1',
      professor: 'Prof. Ana',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Matemática',
    },
    {
      classe: 'A1',
      cursoId: 'c1',
      matriculaId: 'm2',
      professor: 'Prof. Ana',
      situacaoUC: 'Aprovado por Nota',
      unidadeCurricular: 'Matemática',
    },
    {
      classe: 'B2',
      cursoId: 'c1',
      matriculaId: 'm3',
      professor: 'Prof. Bruno',
      situacaoUC: 'Reprovado por Frequência',
      unidadeCurricular: 'Português',
    },
    {
      classe: 'C3',
      cursoId: 'c2',
      matriculaId: 'm4',
      professor: 'Prof. Carla',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Biologia',
    },
    {
      classe: null,
      cursoId: 'c2',
      matriculaId: 'm5',
      professor: 'Prof. Carla',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Biologia',
    },
  ] as ApiFrequenciaDTO[]

  const getPeriodo = (matriculaId: string) =>
    ({ m1: '2024.1', m2: '2024.1', m3: '2023.2', m4: '2023.2', m5: '2022.2' })[matriculaId]

  const all = {
    classe: 'all',
    curso: 'all',
    disciplina: 'all',
    periodo: 'all',
    professor: 'all',
    situacao: 'all',
  }

  it('should return all distinct values when no filter is active', () => {
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, all)

    expect([...result.disciplina].sort()).toEqual(['Biologia', 'Matemática', 'Português'])
    expect([...result.classe].sort()).toEqual(['A1', 'B2', 'C3'])
    expect([...result.professor].sort()).toEqual(['Prof. Ana', 'Prof. Bruno', 'Prof. Carla'])
    expect([...result.situacao].sort()).toEqual([
      'Aprovado por Nota',
      'Em curso',
      'Reprovado por Frequência',
    ])
    expect([...result.periodo].sort()).toEqual(['2022.2', '2023.2', '2024.1'])
  })

  it('should constrain disciplina, classe, professor, situação and período by course', () => {
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, { ...all, curso: 'c1' })

    expect([...result.disciplina].sort()).toEqual(['Matemática', 'Português'])
    expect([...result.classe].sort()).toEqual(['A1', 'B2'])
    expect([...result.professor].sort()).toEqual(['Prof. Ana', 'Prof. Bruno'])
    expect([...result.situacao].sort()).toEqual([
      'Aprovado por Nota',
      'Em curso',
      'Reprovado por Frequência',
    ])
    expect([...result.periodo].sort()).toEqual(['2023.2', '2024.1'])
  })

  it('should cross-constrain filters (disciplina limits classe, professor, período and situação)', () => {
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      ...all,
      curso: 'c1',
      disciplina: 'Matemática',
    })

    expect([...result.classe]).toEqual(['A1'])
    expect([...result.professor]).toEqual(['Prof. Ana'])
    expect([...result.situacao].sort()).toEqual(['Aprovado por Nota', 'Em curso'])
    expect([...result.periodo]).toEqual(['2024.1'])
  })

  it('should constrain disciplina, professor, situação and período by classe', () => {
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      ...all,
      classe: 'B2',
      curso: 'c1',
    })

    expect([...result.disciplina]).toEqual(['Português'])
    expect([...result.professor]).toEqual(['Prof. Bruno'])
    expect([...result.situacao]).toEqual(['Reprovado por Frequência'])
    expect([...result.periodo]).toEqual(['2023.2'])
  })

  it('should keep the selected value in its own option set (exclude-self)', () => {
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      ...all,
      classe: 'A1',
      curso: 'c1',
      disciplina: 'Matemática',
    })

    // Disciplina/classe continuam nas próprias opções, pois o próprio filtro é excluído
    expect(result.disciplina.has('Matemática')).toBe(true)
    expect(result.classe.has('A1')).toBe(true)
  })

  it('should NOT offer values from other filters when the combination is impossible', () => {
    // Biologia não existe no curso c1 → nenhuma classe/professor compatível
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      ...all,
      curso: 'c1',
      disciplina: 'Biologia',
    })

    expect(result.classe.size).toBe(0)
    expect(result.professor.size).toBe(0)
    // A disciplina selecionada não consta nas próprias opções → seria resetada (validação)
    expect(result.disciplina.has('Biologia')).toBe(false)
  })

  it('should ignore registros sem classe (classe null) nas opções de classe', () => {
    const result = getFrequenciasFiltrosCascata(frequencias, getPeriodo, { ...all, curso: 'c2' })

    expect([...result.classe]).toEqual(['C3'])
    // O período do registro sem classe ainda é contabilizado
    expect(result.periodo.has('2022.2')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// sanitizeFrequenciasFiltrosCascata()
// ---------------------------------------------------------------------------
describe('sanitizeFrequenciasFiltrosCascata', () => {
  const frequencias = [
    {
      classe: 'A1',
      cursoId: 'c1',
      matriculaId: 'm1',
      professor: 'Prof. Ana',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Matemática',
    },
    {
      classe: 'A1',
      cursoId: 'c1',
      matriculaId: 'm2',
      professor: 'Prof. Ana',
      situacaoUC: 'Aprovado por Nota',
      unidadeCurricular: 'Matemática',
    },
    {
      classe: 'B2',
      cursoId: 'c1',
      matriculaId: 'm3',
      professor: 'Prof. Bruno',
      situacaoUC: 'Reprovado por Frequência',
      unidadeCurricular: 'Português',
    },
    {
      classe: 'C3',
      cursoId: 'c2',
      matriculaId: 'm4',
      professor: 'Prof. Carla',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Biologia',
    },
    {
      classe: null,
      cursoId: 'c2',
      matriculaId: 'm5',
      professor: 'Prof. Carla',
      situacaoUC: 'Em curso',
      unidadeCurricular: 'Biologia',
    },
  ] as ApiFrequenciaDTO[]

  const getPeriodo = (matriculaId: string) =>
    ({ m1: '2024.1', m2: '2024.1', m3: '2023.2', m4: '2023.2', m5: '2022.2' })[matriculaId]

  const validos = {
    classe: 'A1',
    curso: 'c1',
    disciplina: 'Matemática',
    periodo: '2024.1',
    professor: 'Prof. Ana',
    situacao: 'Em curso',
  }

  it('should keep all selections when the combination is valid (no-op)', () => {
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, validos)
    expect(result).toEqual(validos)
  })

  it('should keep selections that remain valid after a course change (no over-reset)', () => {
    // Matemática não existe em c2, mas a classe C3 existe — só a disciplina deve cair
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      classe: 'C3',
      curso: 'c2',
      disciplina: 'Matemática',
      periodo: 'all',
      professor: 'all',
      situacao: 'all',
    })

    expect(result.curso).toBe('c2')
    expect(result.disciplina).toBe('all')
    expect(result.classe).toBe('C3')
  })

  it('should drop selections that do not exist in the new course', () => {
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      ...validos,
      classe: 'A1', // A1 existe apenas em c1
      curso: 'c2',
    })

    expect(result.classe).toBe('all')
  })

  it('should keep a valid período when it survives a course change', () => {
    // 2023.2 e a classe C3 existem em c2 — ambos devem ser preservados
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      classe: 'C3',
      curso: 'c2',
      disciplina: 'all',
      periodo: '2023.2',
      professor: 'all',
      situacao: 'all',
    })

    expect(result.periodo).toBe('2023.2')
    expect(result.classe).toBe('C3')
  })

  it('should drop all selections when they truly conflict with the new course', () => {
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      classe: 'C3', // não existe em c1
      curso: 'c1',
      disciplina: 'Biologia', // não existe em c1
      periodo: 'all',
      professor: 'all',
      situacao: 'all',
    })

    expect(result.disciplina).toBe('all')
    expect(result.classe).toBe('all')
  })

  it('should keep a consistent subset when selections are mutually incompatible', () => {
    // B2 pertence ao Prof. Bruno; com Prof. Ana selecionado, B2 não coexiste —
    // mas o Prof. Ana continua válido em c1, então ele deve ser preservado.
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      classe: 'B2',
      curso: 'c1',
      disciplina: 'all',
      periodo: 'all',
      professor: 'Prof. Ana',
      situacao: 'all',
    })

    expect(result.professor).toBe('Prof. Ana')
    expect(result.classe).toBe('all')
  })

  it('should sanitize deep-link values that do not exist in the data', () => {
    const result = sanitizeFrequenciasFiltrosCascata(frequencias, getPeriodo, {
      ...validos,
      curso: 'c9', // curso sem registros
    })

    expect(result.disciplina).toBe('all')
    expect(result.classe).toBe('all')
    expect(result.professor).toBe('all')
    expect(result.situacao).toBe('all')
    expect(result.periodo).toBe('all')
  })

  it('should reset everything when there are no frequências', () => {
    const result = sanitizeFrequenciasFiltrosCascata([], getPeriodo, validos)
    expect(result).toEqual({
      classe: 'all',
      curso: 'c1',
      disciplina: 'all',
      periodo: 'all',
      professor: 'all',
      situacao: 'all',
    })
  })
})
