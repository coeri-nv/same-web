'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useMemo, useState } from 'react'

import type { FiltroCascataCampo } from '@/lib/cascata'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { getRotuloPrazo, identificadorCurso } from '@/lib/estagios'

/**
 * Filtros comuns de estágios compartilhados entre as abas via parâmetros de
 * URL (nuqs), no mesmo padrão dos filtros comuns de frequências.
 *
 * Inclui o filtro por nome (do estudante), o filtro-mestre de curso e a
 * cascata prazo → ano → situação → tipo aplicada sobre os estágios carregados.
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
  // Ano de início ("YYYY" ou "all"). Participa da cascata como os demais
  // campos (sem virar filtro-mestre), mas cede lugar ao filtro recém-escolhido.
  const [ano, setAno] = useQueryState('ano', parseAsString.withDefault('all'))
  const [nome, setNome] = useQueryState('nome', parseAsString.withDefault(''))
  const [curso, setCurso] = useQueryState('curso', parseAsString.withDefault('all'))
  const [prazo, setPrazo] = useQueryState('prazo', parseAsString.withDefault('all'))
  const [situacao, setSituacao] = useQueryState('situacao', parseAsString.withDefault('all'))
  const [tipo, setTipo] = useQueryState('tipo', parseAsString.withDefault('all'))

  // Filtros em cascata: o curso é o filtro-mestre (lista completa, nunca
  // sanitizado); os demais campos mostram apenas valores que coexistem com a
  // combinação atual, evitando combinações vazias. Quando o usuário escolhe um
  // filtro, ele passa a ter prioridade (ver `settersUsuario`): o conflito é
  // resolvido descartando os filtros anteriores, nunca a escolha feita agora.
  const campos = useMemo<Array<FiltroCascataCampo<Estagio>>>(
    () => [
      { getValue: identificadorCurso, key: 'curso' },
      { getValue: getRotuloPrazo, key: 'prazo' },
      ...(comFiltroAno
        ? [
            {
              getValue: (row: Estagio) => row.dataInicio?.slice(0, 4) ?? '',
              key: 'ano',
            },
          ]
        : []),
      { getValue: (row) => row.situacao, key: 'situacao' },
      { getValue: (row) => row.tipo, key: 'tipo' },
    ],
    [comFiltroAno],
  )

  const filtros = useMemo(
    () => ({ ano, curso, prazo, situacao, tipo }),
    [ano, curso, prazo, situacao, tipo],
  )

  // Setters usados pela sanitização: não registram a alteração como uma escolha
  // do usuário (por isso não alimentam `ultimoAlterado`).
  const setters = useMemo(
    () => ({ ano: setAno, curso: setCurso, prazo: setPrazo, situacao: setSituacao, tipo: setTipo }),
    [setAno, setCurso, setPrazo, setSituacao, setTipo],
  )

  // Filtro escolhido mais recentemente: nunca é descartado pela cascata. Assim
  // escolher "Futuro" com um ano incompatível limpa o ano em vez de a seleção
  // voltar sozinha para "Todos os prazos", e vice-versa.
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
      ano: marcar('ano', setAno),
      curso: marcar('curso', setCurso),
      prazo: marcar('prazo', setPrazo),
      situacao: marcar('situacao', setSituacao),
      tipo: marcar('tipo', setTipo),
    }
  }, [setAno, setCurso, setPrazo, setSituacao, setTipo])

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis,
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
      // Deadline filter applies to the derived prazo label (ver PRAZO_LABELS)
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
    setUltimoAlterado(null)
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
    setAno: settersUsuario.ano,
    setCurso: settersUsuario.curso,
    setNome,
    setPrazo: settersUsuario.prazo,
    setSituacao: settersUsuario.situacao,
    setTipo: settersUsuario.tipo,
    situacao,
    tipo,
  }
}
