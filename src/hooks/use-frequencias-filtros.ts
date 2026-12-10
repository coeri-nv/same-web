'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useCallback, useMemo, useState } from 'react'

import type { FiltroCascataCampo } from '@/lib/cascata'
import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { ORDENACAO_PERIODO_DESC, useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import {
  estaNaFaixaFaltasFiltro,
  FAIXAS_FALTAS_FILTRO,
  getFrequenciasCascataCampos,
} from '@/lib/frequencias'
import { rotuloCursoComMatriz } from '@/lib/utils'

interface UseFrequenciasFiltrosOptions {
  cursos: Curso[]
  frequencias: Frequencia[]
  students: Student[]
}

/**
 * Filtros da página de Frequências compartilhados por TODAS as abas via
 * parâmetros de URL (nuqs), no mesmo padrão de `useEstagiosFiltros`.
 *
 * Inclui o filtro por nome (do estudante), o filtro-mestre de curso, o filtro
 * por faixa de faltas (as mesmas faixas da aba "Faixas") e a cascata
 * curso → período (de entrada, via matrícula) → disciplina → classe → professor
 * → situação aplicada sobre as frequências carregadas.
 *
 * O filtro escolhido mais recentemente nunca é descartado pela cascata: ao
 * escolher, por exemplo, uma classe incompatível com a disciplina atual, quem
 * cede lugar é a disciplina (e não a escolha recém-feita). Assim, trocar uma
 * seleção nunca parece "não pegar".
 */
export function useFrequenciasFiltros({
  cursos,
  frequencias,
  students,
}: UseFrequenciasFiltrosOptions) {
  const [nome, setNome] = useQueryState('nome', parseAsString.withDefault(''))
  const [curso, setCurso] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodo, setPeriodo] = useQueryState('periodo', parseAsString.withDefault('all'))
  const [disciplina, setDisciplina] = useQueryState('disciplina', parseAsString.withDefault('all'))
  const [classe, setClasse] = useQueryState('classe', parseAsString.withDefault('all'))
  const [professor, setProfessor] = useQueryState('professor', parseAsString.withDefault('all'))
  const [situacao, setSituacao] = useQueryState('situacao', parseAsString.withDefault('all'))
  const [faixa, setFaixa] = useQueryState('faixa', parseAsString.withDefault('all'))

  // Map matrícula → período de entrada (o período não faz parte do contrato da
  // frequência; vem do vínculo do estudante).
  const matriculaPeriodMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const student of students) {
      for (const matricula of student.matriculas) {
        map.set(matricula.id, matricula.periodoEntrada)
      }
    }
    return map
  }, [students])

  const getPeriodo = useCallback(
    (matriculaId: string) => matriculaPeriodMap.get(matriculaId),
    [matriculaPeriodMap],
  )

  const campos = useMemo<Array<FiltroCascataCampo<Frequencia>>>(
    () => getFrequenciasCascataCampos(getPeriodo),
    [getPeriodo],
  )

  const filtros = useMemo(
    () => ({ classe, curso, disciplina, periodo, professor, situacao }),
    [classe, curso, disciplina, periodo, professor, situacao],
  )

  // Setters usados pela sanitização: não registram a alteração como escolha do
  // usuário (por isso não alimentam `ultimoAlterado`).
  const setters = useMemo(
    () => ({
      classe: setClasse,
      disciplina: setDisciplina,
      periodo: setPeriodo,
      professor: setProfessor,
      situacao: setSituacao,
    }),
    [setClasse, setDisciplina, setPeriodo, setProfessor, setSituacao],
  )

  // Filtro escolhido mais recentemente: nunca é descartado pela cascata.
  const [ultimoAlterado, setUltimoAlterado] = useState<null | string>(null)

  const camposImutaveis = useMemo(
    () => (ultimoAlterado && ultimoAlterado !== 'curso' ? ['curso', ultimoAlterado] : ['curso']),
    [ultimoAlterado],
  )

  // Setters entregues às abas: registram a escolha do usuário.
  const settersUsuario = useMemo(() => {
    const marcar = (key: string, setter: (v: string) => void) => (valor: string) => {
      setUltimoAlterado(key)
      void setter(valor)
    }

    return {
      classe: marcar('classe', setClasse),
      curso: marcar('curso', setCurso),
      disciplina: marcar('disciplina', setDisciplina),
      periodo: marcar('periodo', setPeriodo),
      professor: marcar('professor', setProfessor),
      situacao: marcar('situacao', setSituacao),
    }
  }, [setClasse, setCurso, setDisciplina, setPeriodo, setProfessor, setSituacao])

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis,
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: frequencias,
    setters,
  })

  // Opções do filtro-mestre curso (lista completa, da tabela de cursos).
  const cursoOptions = useMemo(() => {
    return [...cursos]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.matrizVinculo - b.matrizVinculo)
      .map((c) => ({ label: rotuloCursoComMatriz(c), value: c.id }))
  }, [cursos])

  /** Aplica os filtros do usuário às frequências. */
  const filteredFrequencias = useMemo(() => {
    const termo = nome.trim().toLowerCase()
    return frequencias.filter((f) => {
      if (curso !== 'all' && f.cursoId !== curso) return false
      if (periodo !== 'all' && matriculaPeriodMap.get(f.matriculaId) !== periodo) return false
      if (disciplina !== 'all' && f.unidadeCurricular !== disciplina) return false
      if (classe !== 'all' && f.classe !== classe) return false
      if (professor !== 'all' && f.professor !== professor) return false
      if (situacao !== 'all' && f.situacaoUC !== situacao) return false
      if (!estaNaFaixaFaltasFiltro(f.percentualFaltasTotal ?? 0, faixa)) return false
      if (termo && !f.estudante.nome.toLowerCase().includes(termo)) return false
      return true
    })
  }, [
    frequencias,
    curso,
    periodo,
    matriculaPeriodMap,
    disciplina,
    classe,
    professor,
    situacao,
    faixa,
    nome,
  ])

  const hasActiveFilters = useMemo(
    () =>
      nome !== '' ||
      curso !== 'all' ||
      periodo !== 'all' ||
      disciplina !== 'all' ||
      classe !== 'all' ||
      professor !== 'all' ||
      situacao !== 'all' ||
      faixa !== 'all',
    [nome, curso, periodo, disciplina, classe, professor, situacao, faixa],
  )

  /** Limpa todos os filtros da página, inclusive os de outras abas. */
  function limpar() {
    setUltimoAlterado(null)
    void setNome('')
    void setCurso('all')
    void setPeriodo('all')
    void setDisciplina('all')
    void setClasse('all')
    void setProfessor('all')
    void setSituacao('all')
    void setFaixa('all')
  }

  return {
    classe,
    classeOptions: opcoesCascata.classe,
    curso,
    cursoOptions,
    disciplina,
    disciplinaOptions: opcoesCascata.disciplina,
    faixa,
    faixaOptions: FAIXAS_FALTAS_FILTRO,
    filteredFrequencias,
    hasActiveFilters,
    limpar,
    nome,
    periodo,
    periodoOptions: opcoesCascata.periodo,
    professor,
    professorOptions: opcoesCascata.professor,
    setClasse: settersUsuario.classe,
    setCurso: settersUsuario.curso,
    setDisciplina: settersUsuario.disciplina,
    setFaixa,
    setNome,
    setPeriodo: settersUsuario.periodo,
    setProfessor: settersUsuario.professor,
    setSituacao: settersUsuario.situacao,
    situacao,
    situacaoOptions: opcoesCascata.situacao,
  }
}
