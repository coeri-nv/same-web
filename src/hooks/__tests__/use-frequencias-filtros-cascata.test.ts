import { act, renderHook, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import type { FrequenciasFiltrosCascataInput } from '@/lib/frequencias'
import type { ApiFrequenciaDTO as Frequencia } from '@/types/api'

import { useFrequenciasFiltrosCascata } from '../use-frequencias-filtros-cascata'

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
] as Frequencia[]

const matriculaPeriodMap = new Map([
  ['m1', '2024.1'],
  ['m2', '2024.1'],
  ['m3', '2023.2'],
  ['m4', '2023.2'],
  ['m5', '2022.2'],
])

const all: FrequenciasFiltrosCascataInput = {
  classe: 'all',
  curso: 'all',
  disciplina: 'all',
  periodo: 'all',
  professor: 'all',
  situacao: 'all',
}

function useHarness(initial: FrequenciasFiltrosCascataInput) {
  const [curso, setCurso] = useState(initial.curso)
  const [disciplina, setDisciplina] = useState(initial.disciplina)
  const [periodo, setPeriodo] = useState(initial.periodo)
  const [professor, setProfessor] = useState(initial.professor)
  const [situacao, setSituacao] = useState(initial.situacao)
  const [classe, setClasse] = useState(initial.classe)

  const result = useFrequenciasFiltrosCascata({
    classe,
    curso,
    disciplina,
    frequencias,
    matriculaPeriodMap,
    periodo,
    professor,
    setClasse,
    setDisciplina,
    setPeriodo,
    setProfessor,
    setSituacao,
    situacao,
  })

  return { ...result, classe, curso, disciplina, periodo, professor, setCurso, situacao }
}

function values(options: { value: string }[]): string[] {
  return options.map((o) => o.value)
}

describe('useFrequenciasFiltrosCascata', () => {
  it('should return all distinct options when no filter is active (período desc, demais asc)', () => {
    const { result } = renderHook(() => useHarness(all))

    expect(values(result.current.disciplinaOptions)).toEqual([
      'Biologia',
      'Matemática',
      'Português',
    ])
    expect(values(result.current.classeOptions)).toEqual(['A1', 'B2', 'C3'])
    expect(values(result.current.professorOptions)).toEqual([
      'Prof. Ana',
      'Prof. Bruno',
      'Prof. Carla',
    ])
    expect(values(result.current.situacaoOptions)).toEqual([
      'Aprovado por Nota',
      'Em curso',
      'Reprovado por Frequência',
    ])
    // Períodos em ordem decrescente (2024.1 antes de 2023.2)
    expect(values(result.current.periodoOptions)).toEqual(['2024.1', '2023.2', '2022.2'])
  })

  it('should constrain the options by the selected curso', () => {
    const { result } = renderHook(() => useHarness({ ...all, curso: 'c1' }))

    expect(values(result.current.disciplinaOptions)).toEqual(['Matemática', 'Português'])
    expect(values(result.current.classeOptions)).toEqual(['A1', 'B2'])
    expect(values(result.current.professorOptions)).toEqual(['Prof. Ana', 'Prof. Bruno'])
    expect(values(result.current.periodoOptions)).toEqual(['2024.1', '2023.2'])
  })

  it('should cross-constrain filters (disciplina limita classe, professor, situação e período)', () => {
    const { result } = renderHook(() =>
      useHarness({ ...all, curso: 'c1', disciplina: 'Matemática' }),
    )

    expect(values(result.current.classeOptions)).toEqual(['A1'])
    expect(values(result.current.professorOptions)).toEqual(['Prof. Ana'])
    expect(values(result.current.situacaoOptions)).toEqual(['Aprovado por Nota', 'Em curso'])
    expect(values(result.current.periodoOptions)).toEqual(['2024.1'])
  })

  it('should ignore registros sem classe (classe null) nas opções de classe', () => {
    const { result } = renderHook(() => useHarness({ ...all, curso: 'c2' }))

    expect(values(result.current.classeOptions)).toEqual(['C3'])
    // O período do registro sem classe continua contabilizado
    expect(values(result.current.periodoOptions)).toEqual(['2023.2', '2022.2'])
  })

  it('should keep the selected value in its own option set (exclude-self)', () => {
    const { result } = renderHook(() =>
      useHarness({ ...all, classe: 'A1', curso: 'c1', disciplina: 'Matemática' }),
    )

    expect(result.current.disciplinaOptions).toContainEqual({
      label: 'Matemática',
      value: 'Matemática',
    })
    expect(result.current.classeOptions).toContainEqual({ label: 'A1', value: 'A1' })
  })

  it('should not reset valid selections', () => {
    const { result } = renderHook(() =>
      useHarness({ ...all, classe: 'A1', curso: 'c1', disciplina: 'Matemática' }),
    )

    expect(result.current.curso).toBe('c1')
    expect(result.current.disciplina).toBe('Matemática')
    expect(result.current.classe).toBe('A1')
  })

  it('should sanitize conflicting selections on mount (deep link)', async () => {
    const { result } = renderHook(() =>
      useHarness({ ...all, classe: 'C3', curso: 'c1', disciplina: 'Biologia' }),
    )

    // Biologia não existe em c1 → disciplina cai; C3 também não existe em c1 → classe cai
    await waitFor(() => {
      expect(result.current.disciplina).toBe('all')
    })
    await waitFor(() => {
      expect(result.current.classe).toBe('all')
    })
    expect(result.current.curso).toBe('c1')
  })

  it('should preserve selections that remain valid after a course change (no over-reset)', async () => {
    const { result } = renderHook(() => useHarness({ ...all, curso: 'c1', periodo: '2023.2' }))

    // 2023.2 existe nos dois cursos (m3 em c1, m4 em c2) → sobrevive à troca
    act(() => {
      result.current.setCurso('c2')
    })

    await waitFor(() => {
      expect(result.current.curso).toBe('c2')
    })
    expect(result.current.periodo).toBe('2023.2')
  })

  it('should drop selections that do not exist in the new curso', async () => {
    const { result } = renderHook(() => useHarness({ ...all, classe: 'A1', curso: 'c1' }))

    // A1 existe apenas em c1 → ao trocar para c2, a classe cai
    act(() => {
      result.current.setCurso('c2')
    })

    await waitFor(() => {
      expect(result.current.classe).toBe('all')
    })
    expect(result.current.curso).toBe('c2')
  })
})
