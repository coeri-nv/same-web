'use client'

import {
  Activity,
  ArrowDown,
  ArrowUp,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Layers,
  Tag,
} from 'lucide-react'
import { parseAsBoolean, parseAsString, useQueryState } from 'nuqs'
import { useMemo, useState } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EstagiosPorMes } from '@/components/charts/estagios-por-mes'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTable } from '@/components/ui/data-table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useEstagiosFiltros } from '@/hooks/use-estagios-filtros'
import { useExport } from '@/hooks/use-export'
import { mediaArredondada, PRAZO_FILTER_OPTIONS } from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber } from '@/lib/utils'

interface EstagiosPeriodoProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

const NOMES_MES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/** Quantidade padrão de anos sobrepostos quando o usuário ainda não escolheu. */
const ANOS_PADRAO = 3

interface PeriodoRow {
  /** "YYYY-MM" (chave de ordenação) */
  chave: string
  finalizados: number
  iniciados: number
  /** Rótulo curto, ex.: "nov/25" */
  mes: string
  /** Iniciados − finalizados no mês (positivo: estoque cresceu) */
  saldo: number
}

/**
 * Aba "Por Período": evolução temporal dos estágios — iniciados e
 * finalizados por mês e saldo global.
 */
export function EstagiosPeriodo({ estagios, onRefresh, refreshing }: EstagiosPeriodoProps) {
  const [ano, setAno] = useQueryState('ano', parseAsString.withDefault('all'))
  const [sobrepor, setSobrepor] = useQueryState('sobrepor', parseAsBoolean.withDefault(false))
  // Anos escolhidos no seletor, no formato "2023,2024,2025"
  const [anosParam, setAnosParam] = useQueryState('anos', parseAsString.withDefault(''))
  const [seletorAnosAberto, setSeletorAnosAberto] = useState(false)

  const {
    curso,
    cursoOptions,
    filteredEstagios,
    hasActiveFilters,
    limpar,
    opcoesCascata,
    orientador,
    prazo,
    setCurso,
    setOrientador,
    setPrazo,
    setSituacao,
    setTipo,
    situacao,
    tipo,
  } = useEstagiosFiltros({ estagios })

  // Anos disponíveis no subset pós-filtros comuns (derivado de dataInicio),
  // em ordem crescente — base do seletor e do filtro "Ano"
  const anosDisponiveis = useMemo(() => {
    const anos = new Set<string>()
    for (const estagio of filteredEstagios) {
      const anoInicio = estagio.dataInicio?.slice(0, 4)
      if (anoInicio) anos.add(anoInicio)
    }
    return [...anos].sort()
  }, [filteredEstagios])

  // Opções do filtro "Ano" (mais recentes primeiro); a opção "Todos os anos"
  // é injetada aqui pois o uso é via customFilters
  const anoOptions = useMemo(
    () => [...anosDisponiveis].reverse().map((a) => ({ label: a, value: a })),
    [anosDisponiveis],
  )

  /**
   * Anos sobrepostos no gráfico. A seleção do usuário fica na URL
   * (`anos=2023,2024`); sem seleção, usa os anos mais recentes com dados.
   */
  const anosSelecionados = useMemo(() => {
    if (anosDisponiveis.length === 0) return []
    if (!anosParam) return anosDisponiveis.slice(-ANOS_PADRAO)
    const escolhidos = new Set(anosParam.split(','))
    const validos = anosDisponiveis.filter((a) => escolhidos.has(a))
    return validos.length > 0 ? validos : anosDisponiveis.slice(-ANOS_PADRAO)
  }, [anosDisponiveis, anosParam])

  /** Marca/desmarca um ano no seletor, mantendo ao menos um ano selecionado. */
  function alternarAnoSelecionado(anoAlvo: string) {
    const selecionados = new Set(anosSelecionados)
    if (selecionados.has(anoAlvo)) {
      if (selecionados.size === 1) return
      selecionados.delete(anoAlvo)
    } else {
      selecionados.add(anoAlvo)
    }
    void setAnosParam(anosDisponiveis.filter((a) => selecionados.has(a)).join(','))
  }

  /**
   * Estágios considerados na aba. Com os anos sobrepostos, é a seleção de anos
   * do seletor; sem sobreposição, o recorte é pelo ano de início selecionado
   * (eixo da aba — gráfico e coluna "Iniciados"); por isso um estágio iniciado
   * no ano filtrado pode aparecer com fechamento em ano subsequente.
   */
  const estagiosPeriodo = useMemo(() => {
    if (sobrepor) {
      const permitidos = new Set(anosSelecionados)
      return filteredEstagios.filter((estagio) =>
        permitidos.has((estagio.dataInicio ?? '').slice(0, 4)),
      )
    }
    if (ano === 'all') return filteredEstagios
    return filteredEstagios.filter((estagio) => (estagio.dataInicio ?? '').startsWith(ano))
  }, [ano, anosSelecionados, filteredEstagios, sobrepor])

  const data = useMemo<PeriodoRow[]>(() => {
    const iniciados = new Map<string, number>()
    const finalizados = new Map<string, number>()

    for (const estagio of estagiosPeriodo) {
      const mesInicio = estagio.dataInicio?.slice(0, 7)
      if (mesInicio) iniciados.set(mesInicio, (iniciados.get(mesInicio) ?? 0) + 1)

      // Fechamentos contam na linha do mês de fechamento (não do início)
      const mesFim = estagio.dataFechamento?.slice(0, 7)
      if (mesFim) finalizados.set(mesFim, (finalizados.get(mesFim) ?? 0) + 1)
    }

    const meses = [...new Set([...iniciados.keys(), ...finalizados.keys()])].filter(Boolean).sort()
    if (meses.length === 0) return []

    const [primeiroAno, primeiroMes] = meses[0].split('-').map(Number)
    const [ultimoAno, ultimoMes] = meses[meses.length - 1].split('-').map(Number)

    const linhas: PeriodoRow[] = []
    // No modo sobreposto só entram meses dos anos marcados — exceto se houver
    // fechamento de um estágio iniciado em ano selecionado, que é mantido.
    const anosPermitidos = sobrepor ? new Set(anosSelecionados) : null
    let ano = primeiroAno
    let mes = primeiroMes
    while (ano < ultimoAno || (ano === ultimoAno && mes <= ultimoMes)) {
      const chave = `${ano}-${String(mes).padStart(2, '0')}`
      const iniciadosMes = iniciados.get(chave) ?? 0
      const finalizadosMes = finalizados.get(chave) ?? 0
      if (anosPermitidos == null || anosPermitidos.has(String(ano)) || finalizadosMes > 0) {
        linhas.push({
          chave,
          finalizados: finalizadosMes,
          iniciados: iniciadosMes,
          mes: rotuloMes(chave),
          saldo: iniciadosMes - finalizadosMes,
        })
      }
      mes += 1
      if (mes > 12) {
        mes = 1
        ano += 1
      }
    }
    return linhas.reverse() // mais recentes primeiro
  }, [anosSelecionados, estagiosPeriodo, sobrepor])

  const stats = useMemo(() => {
    const totalIniciados = data.reduce((acc, linha) => acc + linha.iniciados, 0)
    const totalFinalizados = data.reduce((acc, linha) => acc + linha.finalizados, 0)
    const mesesComInicios = data.filter((linha) => linha.iniciados > 0).length
    const mediaMensalIniciados =
      mesesComInicios > 0 ? Math.round(totalIniciados / mesesComInicios) : null
    const pico = data.reduce<null | PeriodoRow>(
      (melhor, linha) => (melhor == null || linha.iniciados > melhor.iniciados ? linha : melhor),
      null,
    )
    const duracoes: number[] = []
    for (const estagio of estagiosPeriodo) {
      if (!estagio.dataFechamento) continue
      const dias = duracaoFinalizacao(estagio.dataInicio, estagio.dataFechamento)
      if (dias != null) duracoes.push(dias)
    }
    return {
      duracaoMediaFinalizados: mediaArredondada(duracoes),
      mediaMensalIniciados,
      pico,
      saldo: totalIniciados - totalFinalizados,
      totalFinalizados,
      totalIniciados,
    }
  }, [data, estagiosPeriodo])

  const columns: Column<PeriodoRow>[] = [
    {
      accessorKey: 'mes',
      cell: (row) => <span className="text-xs font-medium">{row.mes}</span>,
      exportAccessor: (row) => rotuloCompleto(row.chave),
      header: 'Mês',
      sortable: true,
      sortValue: (row) => row.chave,
      tooltip: 'Mês de máximo no período (início ou fechamento)',
    },
    {
      accessorKey: 'iniciados',
      cell: (row) => (
        <span className="font-medium tabular-nums">{formatNumber(row.iniciados)}</span>
      ),
      exportType: 'number',
      header: 'Iniciados',
      sortable: true,
      sortValue: (row) => row.iniciados,
      tooltip: 'Estágios com data de início no mês',
    },
    {
      accessorKey: 'finalizados',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">{formatNumber(row.finalizados)}</span>
      ),
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Finalizados',
      sortable: true,
      sortValue: (row) => row.finalizados,
      tooltip: 'Estágios com data de fechamento no mês',
    },
    {
      accessorKey: 'saldo',
      cell: (row) => <SaldoCell saldo={row.saldo} />,
      exportType: 'number',
      header: 'Saldo',
      sortable: true,
      sortValue: (row) => row.saldo,
      tooltip: 'Iniciados − finalizados: positivo indica crescimento do estoque em andamento',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: [...data].reverse(), // exportação em ordem cronológica
    reportKey: 'estagios-periodo',
    title: 'Estágios por Período',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={CalendarDays}
        tab="estagios"
        title="Nenhum estágio encontrado"
      />
    )
  }

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description="Somatório das datas de início no relatório"
            icon={CalendarDays}
            title="Iniciados (total)"
            tooltip="Total de estágios com data de início registrada"
            value={stats.totalIniciados}
            variant="blue"
          />
          <StatsCard
            description="Somatório das datas de fechamento"
            icon={CheckCircle2}
            title="Finalizados (total)"
            tooltip="Total de estágios com data de fechamento registrada"
            value={stats.totalFinalizados}
            variant="emerald"
          />
          <StatsCard
            description="Iniciados menos finalizados no período"
            icon={stats.saldo >= 0 ? ArrowUp : ArrowDown}
            title="Saldo Atual"
            tooltip={
              stats.saldo >= 0
                ? 'Mais estágios iniciados do que finalizados — estoque em andamento cresceu'
                : 'Mais estágios finalizados do que iniciados — fluxo de fechamento superou o de início'
            }
            value={formatNumber(stats.saldo)}
            variant={stats.saldo >= 0 ? 'amber' : 'emerald'}
          />
          <StatsCard
            description={
              stats.pico != null && stats.pico.iniciados > 0
                ? `Pico: ${rotuloCompleto(stats.pico.chave)}`
                : 'Sem registros de início'
            }
            icon={ArrowUp}
            title="Média Mensal de Inícios"
            tooltip="Média de estágios iniciados por mês (meses com ao menos um início)"
            value={stats.mediaMensalIniciados != null ? `${stats.mediaMensalIniciados}/mês` : '—'}
          />
        </div>
      </FadeIn>

      <FadeIn delay={60}>
        <div className="rounded-xl border p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
              <CalendarDays className="size-4" />
              {sobrepor
                ? 'Estágios iniciados por mês — anos sobrepostos'
                : 'Estágios iniciados por mês'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="gap-1.5 text-xs"
                onClick={() => void setSobrepor(!sobrepor)}
                size="sm"
                variant={sobrepor ? 'default' : 'outline'}
              >
                <Layers className="size-3.5" />
                Sobrepor anos
              </Button>
              {sobrepor && (
                <Button
                  className="gap-1.5 text-xs"
                  onClick={() => setSeletorAnosAberto(true)}
                  size="sm"
                  variant="outline"
                >
                  <CalendarDays className="size-3.5" />
                  Anos ({anosSelecionados.length})
                </Button>
              )}
            </div>
          </div>
          <EstagiosPorMes estagios={estagiosPeriodo} sobreporAnos={sobrepor} />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{ onChange: setCurso, options: cursoOptions, value: curso }}
          customFilters={[
            // Com os anos sobrepostos, o recorte de anos vem do seletor de anos
            ...(sobrepor
              ? []
              : [
                  {
                    allLabel: 'Todos os anos',
                    icon: Calendar,
                    label: 'Ano de início',
                    onChange: (v: string) => void setAno(v),
                    options: anoOptions,
                    placeholder: 'Ano de início',
                    value: ano,
                  },
                ]),
            {
              allLabel: 'Todos os prazos',
              icon: CalendarClock,
              label: 'Prazo',
              onChange: (v: string) => setPrazo(v),
              options: PRAZO_FILTER_OPTIONS,
              placeholder: 'Prazo',
              value: prazo,
            },
            {
              allLabel: 'Todas as situações',
              icon: Activity,
              label: 'Situação',
              onChange: (v) => setSituacao(v),
              options: opcoesCascata.situacao,
              placeholder: 'Situação',
              value: situacao,
            },
            {
              allLabel: 'Todos os tipos',
              icon: Tag,
              label: 'Tipo',
              onChange: (v) => setTipo(v),
              options: opcoesCascata.tipo,
              placeholder: 'Tipo',
              value: tipo,
            },
            {
              allLabel: 'Todos os orientadores',
              icon: GraduationCap,
              label: 'Orientador',
              onChange: (v) => setOrientador(v),
              options: opcoesCascata.orientador,
              placeholder: 'Orientador',
              value: orientador,
            },
          ]}
          hasActiveFilters={hasActiveFilters || (!sobrepor && ano !== 'all')}
          onClear={() => {
            limpar()
            void setAno('all')
          }}
        />
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios-periodo"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn delay={180}>
        <DataTable
          columns={columns}
          data={data}
          emptyMessage="Nenhum resultado para os filtros aplicados."
          keyExtractor={(row) => row.chave}
          pageSize={10}
        />
      </FadeIn>

      <Dialog onOpenChange={setSeletorAnosAberto} open={seletorAnosAberto}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Anos sobrepostos</DialogTitle>
            <DialogDescription>
              Marque os anos que devem aparecer no gráfico, um por linha, comparando os mesmos
              meses. Pelo menos um ano permanece selecionado.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-72 space-y-0.5 overflow-y-auto">
            {[...anosDisponiveis].reverse().map((anoOpcao) => {
              const marcado = anosSelecionados.includes(anoOpcao)
              const id = `sobrepor-ano-${anoOpcao}`
              return (
                <div
                  className="hover:bg-muted/60 flex items-center gap-2.5 rounded-md px-2 py-1.5"
                  key={anoOpcao}
                >
                  <Checkbox
                    checked={marcado}
                    disabled={marcado && anosSelecionados.length === 1}
                    id={id}
                    onCheckedChange={() => alternarAnoSelecionado(anoOpcao)}
                  />
                  <label className="cursor-pointer text-sm select-none" htmlFor={id}>
                    {anoOpcao}
                  </label>
                </div>
              )
            })}
          </div>

          <DialogFooter>
            <Button onClick={() => setSeletorAnosAberto(false)} size="sm" variant="outline">
              Concluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Dias entre duas datas ISO "YYYY-MM-DD" (em UTC, sem fuso local). */
function duracaoFinalizacao(a: string, b: string): null | number {
  if (!a || !b) return null
  const [anoA, mesA, diaA] = a.split('-').map(Number)
  const [anoB, mesB, diaB] = b.split('-').map(Number)
  const ms = Date.UTC(anoB, mesB - 1, diaB) - Date.UTC(anoA, mesA - 1, diaA)
  return Math.max(0, Math.round(ms / 86_400_000))
}

/** Rótulo completo do mês, ex.: "outubro de 2025" (usado na exportação). */
function rotuloCompleto(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  const nome = NOMES_MES[mes - 1] ?? ''
  return nome ? `${nome} de ${ano}` : chave
}

/** Rótulo curto de mês, ex.: "nov/25". */
function rotuloMes(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  if (!ano || !mes) return chave
  return `${NOMES_MES[mes - 1]?.slice(0, 3) ?? '?'}/${String(ano % 100)}`
}

/** Realce do saldo mensal: positivo (crescimento) em âmbar, negativo em verde. */
function SaldoCell({ saldo }: { saldo: number }) {
  if (saldo === 0) {
    return <span className="text-muted-foreground tabular-nums">0</span>
  }
  const positivo = saldo > 0
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium tabular-nums ${
        positivo ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
      }`}
    >
      {positivo ? '+' : ''}
      {formatNumber(saldo)}
      <span className="text-[10px] opacity-70">{positivo ? '▲' : '▼'}</span>
    </span>
  )
}
