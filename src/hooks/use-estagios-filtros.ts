'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { FiltroCascataCampo } from '@/lib/cascata'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { getRotuloPrazo, identificadorCurso } from '@/lib/estagios'

/**
 * Filtros comuns de estágios compartilhados entre as abas via parâmetros de
 * URL (nuqs), no mesmo padrão dos filtros comuns de frequências.
 *
 * Inclui o filtro por nome (do estudante), o filtro-mestre de curso e a
 * cascata prazo → situação → tipo aplicada sobre os estágios carregados.
 *
 * O filtro por ano de início é opcional (`comFiltroAno`) porque nem toda aba se
 * beneficia dele: Cargas não varia por ano e Por Período já tem o seu próprio
 * recorte (inclusive o modo de anos sobrepostos).
 */
export function useEstagiosFiltros({
  comFiltroAno = false,
  estagios,
}: {
  /** Habilita o filtro por ano de início (mesmo `ano` da URL usado em Por Período). */
  comFiltroAno?: boolean
  estagios: Estagio[]
}) {
  // Ano de início ("YYYY" ou "all"). Fora da cascata: reduz os dados, mas não
  // deve apagar opções de tipo/situação/prazo.
  const [ano, setAno] = useQueryState('ano', parseAsString.withDefault('all'))
  const [nome, setNome] = useQueryState('nome', parseAsString.withDefault(''))
  const [curso, setCurso] = useQueryState('curso', parseAsString.withDefault('all'))
  const [prazo, setPrazo] = useQueryState('prazo', parseAsString.withDefault('all'))
  const [situacao, setSituacao] = useQueryState('situacao', parseAsString.withDefault('all'))
  const [tipo, setTipo] = useQueryState('tipo', parseAsString.withDefault('all'))

  // Filtros em cascata: o curso é o filtro-mestre (lista completa, nunca
  // sanitizado); prazo, situação e tipo mostram apenas valores que coexistem
  // com a combinação atual, evitando combinações vazias.
  const campos = useMemo<Array<FiltroCascataCampo<Estagio>>>(
    () => [
      { getValue: identificadorCurso, key: 'curso' },
      { getValue: getRotuloPrazo, key: 'prazo' },
      { getValue: (row) => row.situacao, key: 'situacao' },
      { getValue: (row) => row.tipo, key: 'tipo' },
    ],
    [],
  )

  const filtros = useMemo(() => ({ curso, prazo, situacao, tipo }), [curso, prazo, situacao, tipo])

  const setters = useMemo(
    () => ({ curso: setCurso, prazo: setPrazo, situacao: setSituacao, tipo: setTipo }),
    [setCurso, setPrazo, setSituacao, setTipo],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    registros: estagios,
    setters,
  })

  // Opções do filtro-mestre curso (lista completa, derivada de todos os estágios).
  // Sem o placeholder "Todos os cursos": a FilterBar já injeta esse item quando o
  // filtro usa a prop courseFilter (mesma convenção de use-frequencias-filtros-comuns).
  // Abas que passam o curso via customFilters precisam adicionar o placeholder manualmente.
  const cursoOptions = useMemo(() => {
    const cursoSet = new Set(estagios.map(identificadorCurso))
    return [...cursoSet]
      .filter((c) => c !== '—')
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((c) => ({ label: c, value: c }))
  }, [estagios])

  /** Aplica os filtros do usuário aos estágios */
  /** Opções do filtro por ano de início (lista completa, mais recentes primeiro). */
  const anoOptions = useMemo(() => {
    const anos = new Set<string>()
    for (const estagio of estagios) {
      const anoInicio = estagio.dataInicio?.slice(0, 4)
      if (anoInicio) anos.add(anoInicio)
    }
    return [...anos]
      .sort()
      .reverse()
      .map((a) => ({ label: a, value: a }))
  }, [estagios])

  /** Aplica os filtros do usuário aos estágios */
  const filteredEstagios = useMemo(() => {
    return estagios.filter((estagio) => {
      // Start-year filter (same axis as the Por Período tab)
      if (comFiltroAno && ano !== 'all' && !(estagio.dataInicio ?? '').startsWith(ano)) return false
      // Name filter applies to the student
      if (nome && !(estagio.estudanteNome ?? '').toLowerCase().includes(nome.toLowerCase()))
        return false
      // Course filter applies to the snapshot course label
      if (curso !== 'all' && identificadorCurso(estagio) !== curso) return false
      // Situation filter applies to the estágio situation
      if (situacao !== 'all' && estagio.situacao !== situacao) return false
      // Type filter applies to the estágio type
      if (tipo !== 'all' && estagio.tipo !== tipo) return false
      // Deadline filter applies to the derived prazo (Em dia/Atrasado/Futuro)
      if (prazo !== 'all' && getRotuloPrazo(estagio) !== prazo) return false
      return true
    })
  }, [estagios, ano, comFiltroAno, curso, nome, prazo, situacao, tipo])

  const hasActiveFilters = useMemo(
    () =>
      (comFiltroAno && ano !== 'all') ||
      nome !== '' ||
      curso !== 'all' ||
      prazo !== 'all' ||
      situacao !== 'all' ||
      tipo !== 'all',
    [ano, comFiltroAno, nome, curso, prazo, situacao, tipo],
  )

  /** Limpa todos os filtros de uma vez. */
  function limpar() {
    if (comFiltroAno) void setAno('all')
    void setCurso('all')
    void setNome('')
    void setPrazo('all')
    void setSituacao('all')
    void setTipo('all')
  }

  return {
    ano,
    anoOptions,
    curso,
    cursoOptions,
    filteredEstagios,
    filtros,
    hasActiveFilters,
    limpar,
    nome,
    opcoesCascata,
    prazo,
    setAno,
    setCurso,
    setNome,
    setPrazo,
    setSituacao,
    setTipo,
    situacao,
    tipo,
  }
}
