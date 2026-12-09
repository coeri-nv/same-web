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
  classeOptions: FilterOption[]
  disciplinaOptions: FilterOption[]
  periodoOptions: FilterOption[]
  professorOptions: FilterOption[]
  situacaoOptions: FilterOption[]
}

interface UseFrequenciasFiltrosCascataOptions {
  classe?: string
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
  setClasse?: (value: string) => void
  /** Setters opcionais: campos sem setter não participam da sanitização. */
  setDisciplina?: (value: string) => void
  setPeriodo?: (value: string) => void
  setProfessor?: (value: string) => void
  setSituacao?: (value: string) => void
  situacao?: string
}

/**
 * Hook dos filtros em cascata da página de Frequências — wrapper fino sobre o
 * hook genérico `useFiltrosCascata` com os campos específicos de frequência
 * (curso-mestre, período via matrícula, disciplina, classe, professor, situação).
 *
 * Períodos são ordenados em ordem decrescente (ex.: 2024.1 antes de 2023.2) e
 * os demais campos em ordem alfabética, de forma consistente entre as abas.
 */
export function useFrequenciasFiltrosCascata({
  classe = 'all',
  curso,
  disciplina = 'all',
  frequencias,
  matriculaPeriodMap,
  periodo = 'all',
  professor = 'all',
  setClasse,
  setDisciplina,
  setPeriodo,
  setProfessor,
  setSituacao,
  situacao = 'all',
}: UseFrequenciasFiltrosCascataOptions): FrequenciasFiltrosCascataResult {
  const getPeriodo = useCallback(
    (matriculaId: string) => matriculaPeriodMap.get(matriculaId),
    [matriculaPeriodMap],
  )

  const campos = useMemo(() => getFrequenciasCascataCampos(getPeriodo), [getPeriodo])

  const filtros = useMemo(
    () => ({ classe, curso, disciplina, periodo, professor, situacao }),
    [curso, disciplina, periodo, professor, situacao, classe],
  )

  const setters = useMemo(
    () => ({
      classe: setClasse,
      disciplina: setDisciplina,
      periodo: setPeriodo,
      professor: setProfessor,
      situacao: setSituacao,
    }),
    [setDisciplina, setPeriodo, setProfessor, setSituacao, setClasse],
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
    classeOptions: opcoes.classe,
    disciplinaOptions: opcoes.disciplina,
    periodoOptions: opcoes.periodo,
    professorOptions: opcoes.professor,
    situacaoOptions: opcoes.situacao,
  }
}
