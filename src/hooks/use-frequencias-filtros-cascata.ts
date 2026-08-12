'use client'

import { useCallback, useMemo } from 'react'

import type { ApiFrequenciaDTO as Frequencia } from '@/types/api'

import { ORDENACAO_PERIODO_DESC, useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { getFrequenciasCascataCampos } from '@/lib/frequencias'

interface FilterOption {
  label: string
  value: string
}

interface FrequenciasFiltrosCascataResult {
  disciplinaOptions: FilterOption[]
  periodoOptions: FilterOption[]
  professorOptions: FilterOption[]
  situacaoOptions: FilterOption[]
  turmaOptions: FilterOption[]
}

interface UseFrequenciasFiltrosCascataOptions {
  /** Curso selecionado — filtro-mestre, sempre aplicado e nunca restringido. */
  curso: string
  disciplina?: string
  frequencias: Frequencia[]
  /**
   * Mapa matrícula → período de entrada (do hook de filtros comuns), usado para
   * resolver o período de cada registro no cruzamento em cascata.
   */
  matriculaPeriodMap: Map<string, string>
  periodo?: string
  professor?: string
  /** Setters opcionais: campos sem setter não participam da sanitização. */
  setDisciplina?: (value: string) => void
  setPeriodo?: (value: string) => void
  setProfessor?: (value: string) => void
  setSituacao?: (value: string) => void
  setTurma?: (value: string) => void
  situacao?: string
  turma?: string
}

/**
 * Hook dos filtros em cascata da página de Frequências — wrapper fino sobre o
 * hook genérico `useFiltrosCascata` com os campos específicos de frequência
 * (curso-mestre, período via matrícula, disciplina, turma, professor, situação).
 *
 * Períodos são ordenados em ordem decrescente (ex.: 2024.1 antes de 2023.2) e
 * os demais campos em ordem alfabética, de forma consistente entre as abas.
 */
export function useFrequenciasFiltrosCascata({
  curso,
  disciplina = 'all',
  frequencias,
  matriculaPeriodMap,
  periodo = 'all',
  professor = 'all',
  setDisciplina,
  setPeriodo,
  setProfessor,
  setSituacao,
  setTurma,
  situacao = 'all',
  turma = 'all',
}: UseFrequenciasFiltrosCascataOptions): FrequenciasFiltrosCascataResult {
  const getPeriodo = useCallback(
    (matriculaId: string) => matriculaPeriodMap.get(matriculaId),
    [matriculaPeriodMap],
  )

  const campos = useMemo(() => getFrequenciasCascataCampos(getPeriodo), [getPeriodo])

  const filtros = useMemo(
    () => ({ curso, disciplina, periodo, professor, situacao, turma }),
    [curso, disciplina, periodo, professor, situacao, turma],
  )

  const setters = useMemo(
    () => ({
      disciplina: setDisciplina,
      periodo: setPeriodo,
      professor: setProfessor,
      situacao: setSituacao,
      turma: setTurma,
    }),
    [setDisciplina, setPeriodo, setProfessor, setSituacao, setTurma],
  )

  const opcoes = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: frequencias,
    setters,
  })

  return {
    disciplinaOptions: opcoes.disciplina,
    periodoOptions: opcoes.periodo,
    professorOptions: opcoes.professor,
    situacaoOptions: opcoes.situacao,
    turmaOptions: opcoes.turma,
  }
}
