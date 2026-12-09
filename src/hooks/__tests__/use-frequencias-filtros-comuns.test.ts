import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

const { useQueryState } = vi.hoisted(() => ({ useQueryState: vi.fn() }))
vi.mock('nuqs', () => ({
  parseAsString: { withDefault: vi.fn(() => 'all') },
  useQueryState,
}))

import { useFrequenciasFiltrosComuns } from '../use-frequencias-filtros-comuns'

const cursos = [
  { id: 'c2', matrizVinculo: 20231, nome: 'Direito' },
  { id: 'c1', matrizVinculo: 20221, nome: 'Engenharia' },
] as Curso[]

const students = [
  {
    id: 's1',
    matriculas: [{ id: 'm1', periodoEntrada: '2024.1' }],
  },
  {
    id: 's2',
    matriculas: [
      { id: 'm2', periodoEntrada: '2023.2' },
      { id: 'm3', periodoEntrada: '2024.1' },
    ],
  },
] as unknown as Student[]

const frequencias = [
  { cursoId: 'c1', matriculaId: 'm1', unidadeCurricular: 'Matemática' },
  { cursoId: 'c1', matriculaId: 'm2', unidadeCurricular: 'Física' },
  { cursoId: 'c2', matriculaId: 'm3', unidadeCurricular: 'Biologia' },
] as Frequencia[]

const props = { cursos, frequencias, students }

interface QueryState {
  curso: string
  periodo: string
}

/** Simula o estado de URL do nuqs: setters atualizam o estado compartilhado. */
function setupQueryState(initial: Partial<QueryState> = {}) {
  const state: QueryState = { curso: 'all', periodo: 'all', ...initial }
  const setters = {
    curso: vi.fn((value: string) => {
      state.curso = value
    }),
    periodo: vi.fn((value: string) => {
      state.periodo = value
    }),
  }

  useQueryState.mockImplementation((key: string) =>
    key === 'curso' ? [state.curso, setters.curso] : [state.periodo, setters.periodo],
  )

  return { setters, state }
}

describe('useFrequenciasFiltrosComuns', () => {
  beforeEach(() => {
    useQueryState.mockReset()
  })

  it('should start with no active filters and all frequências', () => {
    setupQueryState()

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    expect(result.current.cursoFilter).toBe('all')
    expect(result.current.periodoFilter).toBe('all')
    expect(result.current.hasActiveFilters).toBe(false)
    expect(result.current.filteredFrequencias).toHaveLength(3)
  })

  it('should sort curso options by name (pt-BR), include the matriz and use id as value', () => {
    setupQueryState()

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    expect(result.current.cursoOptions).toEqual([
      { label: 'Direito (Matriz 20231)', value: 'c2' },
      { label: 'Engenharia (Matriz 20221)', value: 'c1' },
    ])
  })

  it('should build the matrícula → período map from the students', () => {
    setupQueryState()

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    expect(result.current.matriculaPeriodMap.size).toBe(3)
    expect(result.current.matriculaPeriodMap.get('m1')).toBe('2024.1')
    expect(result.current.matriculaPeriodMap.get('m2')).toBe('2023.2')
    expect(result.current.matriculaPeriodMap.get('m3')).toBe('2024.1')
  })

  it('should filter frequências by curso', () => {
    const { state } = setupQueryState()
    state.curso = 'c1'

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    expect(result.current.hasActiveFilters).toBe(true)
    expect(result.current.filteredFrequencias.map((f) => f.unidadeCurricular)).toEqual([
      'Matemática',
      'Física',
    ])
  })

  it('should filter frequências by período de entrada', () => {
    const { state } = setupQueryState()
    state.periodo = '2024.1'

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    // m1 (Matemática) e m3 (Biologia) pertencem a estudantes com ingresso em 2024.1
    expect(result.current.filteredFrequencias.map((f) => f.unidadeCurricular).sort()).toEqual([
      'Biologia',
      'Matemática',
    ])
  })

  it('should combine curso and período filters', () => {
    const { state } = setupQueryState()
    state.curso = 'c2'
    state.periodo = '2024.1'

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    expect(result.current.filteredFrequencias.map((f) => f.unidadeCurricular)).toEqual(['Biologia'])
  })

  it('should return an empty list when no frequência matches', () => {
    const { state } = setupQueryState()
    state.periodo = '2022.2'

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    expect(result.current.filteredFrequencias).toEqual([])
  })

  it('should clear both filters via clearFiltrosComuns', () => {
    const { setters } = setupQueryState()

    const { result } = renderHook(() => useFrequenciasFiltrosComuns(props))

    act(() => {
      result.current.clearFiltrosComuns()
    })

    expect(setters.curso).toHaveBeenCalledWith('all')
    expect(setters.periodo).toHaveBeenCalledWith('all')
  })
})
