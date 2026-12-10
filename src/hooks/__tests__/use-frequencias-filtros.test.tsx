import { act, renderHook, waitFor } from '@testing-library/react'
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing'
import { describe, expect, it } from 'vitest'

import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { useFrequenciasFiltros } from '../use-frequencias-filtros'

const cursos = [
  { id: 'c2', matrizVinculo: 20231, nome: 'Direito' },
  { id: 'c1', matrizVinculo: 20221, nome: 'Engenharia' },
] as Curso[]

const base = {
  aulasPeriodo: 20,
  createdAt: '',
  emailInstitucional: null,
  faltas: 2,
  percentualFaltasNoPeriodo: 10,
  percentualFaltasTotal: 10,
  quantidadeAulas: 40,
  updatedAt: '',
}

const frequencias = [
  {
    ...base,
    classe: 'A1',
    cursoId: 'c1',
    estudante: { codigoMatricula: '1', id: 's1', nome: 'Ana' },
    estudanteId: 's1',
    id: 'f1',
    matriculaId: 'm1',
    professor: 'Prof. Ana',
    situacaoUC: 'Em curso',
    unidadeCurricular: 'Matemática',
  },
  {
    ...base,
    classe: 'A1',
    cursoId: 'c1',
    estudante: { codigoMatricula: '2', id: 's2', nome: 'Bruno' },
    estudanteId: 's2',
    id: 'f2',
    matriculaId: 'm2',
    professor: 'Prof. Ana',
    situacaoUC: 'Aprovado por Nota',
    unidadeCurricular: 'Matemática',
  },
  {
    ...base,
    classe: 'B2',
    cursoId: 'c1',
    estudante: { codigoMatricula: '3', id: 's3', nome: 'Carla' },
    estudanteId: 's3',
    id: 'f3',
    matriculaId: 'm3',
    professor: 'Prof. Bruno',
    situacaoUC: 'Reprovado por Frequência',
    unidadeCurricular: 'Português',
  },
  {
    ...base,
    classe: 'C3',
    cursoId: 'c2',
    estudante: { codigoMatricula: '4', id: 's4', nome: 'Diego' },
    estudanteId: 's4',
    id: 'f4',
    matriculaId: 'm4',
    professor: 'Prof. Carla',
    situacaoUC: 'Em curso',
    unidadeCurricular: 'Biologia',
  },
  {
    ...base,
    classe: null,
    cursoId: 'c2',
    estudante: { codigoMatricula: '5', id: 's5', nome: 'Elisa' },
    estudanteId: 's5',
    id: 'f5',
    matriculaId: 'm5',
    professor: 'Prof. Carla',
    situacaoUC: 'Em curso',
    unidadeCurricular: 'Biologia',
  },
] as Frequencia[]

const students = [
  { id: 's1', matriculas: [{ id: 'm1', periodoEntrada: '2024.1' }] },
  { id: 's2', matriculas: [{ id: 'm2', periodoEntrada: '2024.1' }] },
  { id: 's3', matriculas: [{ id: 'm3', periodoEntrada: '2023.2' }] },
  { id: 's4', matriculas: [{ id: 'm4', periodoEntrada: '2023.2' }] },
  { id: 's5', matriculas: [{ id: 'm5', periodoEntrada: '2022.2' }] },
] as unknown as Student[]

const props = { cursos, frequencias, students }

function renderFiltros(searchParams?: string) {
  return renderHook(() => useFrequenciasFiltros(props), {
    wrapper: withNuqsTestingAdapter({ hasMemory: true, searchParams }),
  })
}

function values(options: { value: string }[]): string[] {
  return options.map((o) => o.value)
}

describe('useFrequenciasFiltros', () => {
  it('should sort curso options by name and include the matriz in the label', () => {
    const { result } = renderFiltros()

    expect(result.current.cursoOptions).toEqual([
      { label: 'Direito (Matriz 20231)', value: 'c2' },
      { label: 'Engenharia (Matriz 20221)', value: 'c1' },
    ])
  })

  it('should return all distinct options when no filter is active (período desc)', () => {
    const { result } = renderFiltros()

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
    expect(values(result.current.periodoOptions)).toEqual(['2024.1', '2023.2', '2022.2'])
  })

  it('should load only the disciplinas of the selected curso', () => {
    const { result } = renderFiltros('?curso=c1')

    expect(values(result.current.disciplinaOptions)).toEqual(['Matemática', 'Português'])
    expect(values(result.current.classeOptions)).toEqual(['A1', 'B2'])
    expect(values(result.current.professorOptions)).toEqual(['Prof. Ana', 'Prof. Bruno'])
    expect(values(result.current.periodoOptions)).toEqual(['2024.1', '2023.2'])
  })

  it('should ignore registros without classe nas opções de classe', () => {
    const { result } = renderFiltros('?curso=c2')

    expect(values(result.current.classeOptions)).toEqual(['C3'])
  })

  it('should filter the frequências by every filter (curso, período, disciplina, classe, professor, situação, nome)', () => {
    const { result } = renderFiltros('?curso=c1&disciplina=Matemática&situacao=Em%20curso')
    expect(result.current.filteredFrequencias.map((f) => f.id)).toEqual(['f1'])

    const porNome = renderFiltros('?nome=carla')
    expect(porNome.result.current.filteredFrequencias.map((f) => f.id)).toEqual(['f3'])

    const porPeriodo = renderFiltros('?periodo=2024.1')
    expect(porPeriodo.result.current.filteredFrequencias.map((f) => f.id).sort()).toEqual([
      'f1',
      'f2',
    ])

    const porClasse = renderFiltros('?classe=C3')
    expect(porClasse.result.current.filteredFrequencias.map((f) => f.id)).toEqual(['f4'])

    const porProfessor = renderFiltros('?professor=Prof.%20Carla')
    expect(porProfessor.result.current.filteredFrequencias.map((f) => f.id).sort()).toEqual([
      'f4',
      'f5',
    ])
  })

  it('should keep the recém-escolhido filter when it conflicts with earlier ones (última escolha vence)', async () => {
    // B2 existe em c1, mas não coexiste com período 2024.1 + disciplina Matemática.
    const { result } = renderFiltros('?curso=c1&periodo=2024.1&disciplina=Matemática')

    act(() => {
      result.current.setClasse('B2')
    })

    await waitFor(() => {
      expect(result.current.classe).toBe('B2')
    })

    // A classe escolhida permanece; quem cede são período e disciplina.
    expect(result.current.disciplina).toBe('all')
    expect(result.current.periodo).toBe('all')
    expect(result.current.curso).toBe('c1')
  })

  it('should sanitize deep-link values that do not exist (curso como filtro-mestre)', async () => {
    const { result } = renderFiltros('?curso=c1&disciplina=Biologia&classe=C3')

    await waitFor(() => {
      expect(result.current.disciplina).toBe('all')
    })
    await waitFor(() => {
      expect(result.current.classe).toBe('all')
    })
    expect(result.current.curso).toBe('c1')
  })

  it('should clear every filter of the page (all tabs) at once', async () => {
    const { result } = renderFiltros('?curso=c1&disciplina=Matemática&classe=A1&nome=ana')

    act(() => {
      result.current.limpar()
    })

    await waitFor(() => {
      expect(result.current.curso).toBe('all')
    })
    expect(result.current.disciplina).toBe('all')
    expect(result.current.classe).toBe('all')
    expect(result.current.nome).toBe('')
    expect(result.current.hasActiveFilters).toBe(false)
  })
})
