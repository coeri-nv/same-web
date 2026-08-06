'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

interface UseFrequenciasFiltrosComunsOptions {
  cursos: Curso[]
  frequencias: Frequencia[]
  students: Student[]
}

/**
 * Filtros comuns a todas as abas da página de Frequências: Curso e Período de
 * entrada.
 *
 * Cada registro de frequência traz o próprio `cursoId` direto da API; o
 * período de entrada vem do vínculo (matrícula) do estudante. O hook retorna as
 * frequências já filtradas para alimentar a agregação/visualização de cada aba,
 * além das opções e setters prontos para o `FilterBar` (mesmas chaves de URL
 * usadas na aba Geral, então os filtros persistem entre abas).
 */
export function useFrequenciasFiltrosComuns({
  cursos,
  frequencias,
  students,
}: UseFrequenciasFiltrosComunsOptions) {
  const [cursoFilter, setCursoFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodoFilter, setPeriodoFilter] = useQueryState(
    'periodo',
    parseAsString.withDefault('all'),
  )

  const cursoOptions = useMemo(() => {
    return [...cursos]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((curso) => ({ label: curso.nome, value: curso.id }))
  }, [cursos])

  // Map matrícula → período de entrada para o filtro de período
  // (mesmo padrão das outras páginas do sistema)
  const matriculaPeriodMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const student of students) {
      for (const matricula of student.matriculas) {
        map.set(matricula.id, matricula.periodoEntrada)
      }
    }
    return map
  }, [students])

  const periodoOptions = useMemo(() => {
    const periodoSet = new Set<string>()
    for (const f of frequencias) {
      const periodo = matriculaPeriodMap.get(f.matriculaId)
      if (periodo) periodoSet.add(periodo)
    }
    return [...periodoSet].sort((a, b) => b.localeCompare(a)).map((p) => ({ label: p, value: p }))
  }, [frequencias, matriculaPeriodMap])

  const filteredFrequencias = useMemo(() => {
    return frequencias.filter((f) => {
      if (cursoFilter !== 'all' && f.cursoId !== cursoFilter) return false
      if (periodoFilter !== 'all' && matriculaPeriodMap.get(f.matriculaId) !== periodoFilter)
        return false
      return true
    })
  }, [cursoFilter, frequencias, matriculaPeriodMap, periodoFilter])

  const hasActiveFilters = cursoFilter !== 'all' || periodoFilter !== 'all'

  const clearFiltrosComuns = () => {
    setCursoFilter('all')
    setPeriodoFilter('all')
  }

  return {
    clearFiltrosComuns,
    cursoFilter,
    cursoOptions,
    filteredFrequencias,
    hasActiveFilters,
    periodoFilter,
    periodoOptions,
    setCursoFilter,
    setPeriodoFilter,
  }
}
