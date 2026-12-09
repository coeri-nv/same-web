'use client'

import {
  Activity,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  FileQuestion,
  GraduationCap,
  Tag,
  Timer,
} from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EstagiosPrazo } from '@/components/charts/estagios-prazo'
import { SituacaoEstagioBadge } from '@/components/estagios/situacao-estagio-badge'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useEstagiosFiltros } from '@/hooks/use-estagios-filtros'
import { useExport } from '@/hooks/use-export'
import {
  contarPorPrazo,
  diasAtrasoEstagio,
  getPrazoEstagio,
  hojeISO,
  identificadorCurso,
  mediaArredondada,
  PRAZO_FILTER_OPTIONS,
} from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercent, formatPercentValue } from '@/lib/utils'

interface EstagiosPrazosProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

const NOMES_MES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
]

interface AtrasadoRow {
  curso: string
  diasAtraso: number
  estagio: Estagio
  orientador: string
  previsao: string
}

interface VencimentoRow {
  /** "YYYY-MM" da previsão de encerramento (chave de ordenação) */
  chave: string
  /** Rótulo curto do mês (ex.: "nov/25") */
  mes: string
  /** Quantidade de estágios em dia com vencimento no mês */
  vencimentos: number
}

/**
 * Aba "Prazos & Atrasos": donut de prazos, vencimentos futuros por mês e
 * lista dos estágios atrasados com dias em atraso.
 */
export function EstagiosPrazos({ estagios, onRefresh, refreshing }: EstagiosPrazosProps) {
  const {
    ano,
    anoOptions,
    curso,
    cursoOptions,
    filteredEstagios,
    hasActiveFilters,
    limpar,
    opcoesCascata,
    orientador,
    prazo,
    setAno,
    setCurso,
    setOrientador,
    setPrazo,
    setSituacao,
    setTipo,
    situacao,
    tipo,
  } = useEstagiosFiltros({ comFiltroAno: true, estagios })

  // Estágios atrasados (em andamento com previsão vencida)
  const atrasados = useMemo(
    () => filteredEstagios.filter((estagio) => getPrazoEstagio(estagio) === 'atrasado'),
    [filteredEstagios],
  )

  // Mesmas categorias dos cards do dashboard e do gráfico "Situação dos prazos".
  const contagem = useMemo(() => contarPorPrazo(filteredEstagios), [filteredEstagios])

  const diasAtrasoMedio = useMemo(
    () =>
      mediaArredondada(
        atrasados.flatMap((estagio) => {
          const dias = diasAtrasoEstagio(estagio)
          return dias != null ? [dias] : []
        }),
      ),
    [atrasados],
  )

  /**
   * Vencimentos futuros: previsões de encerramento de estágios "No prazo"
   * (em andamento com previsão vigente), agrupadas por mês — plano antecipado
   * de encerramentos.
   */
  const vencimentos = useMemo<VencimentoRow[]>(() => {
    const hoje = hojeData()
    const porMes = new Map<string, number>()

    for (const estagio of filteredEstagios) {
      if (getPrazoEstagio(estagio) !== 'no_prazo') continue
      const previsao = estagio.dataPrevisaoEncerramento
      if (!previsao) continue
      const [ano, mes] = previsao.split('-').map(Number)
      if (new Date(ano, mes - 1, 15).getTime() < hoje.getTime()) continue
      porMes.set(previsao.slice(0, 7), (porMes.get(previsao.slice(0, 7)) ?? 0) + 1)
    }

    return [...porMes.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([chave, vencimentosMes]) => ({
        chave,
        mes: rotuloMes(chave),
        vencimentos: vencimentosMes,
      }))
  }, [filteredEstagios])

  const atrasadosRows = useMemo<AtrasadoRow[]>(
    () =>
      atrasados
        .map((estagio) => ({
          curso: identificadorCurso(estagio),
          diasAtraso: diasAtrasoEstagio(estagio) ?? 0,
          estagio,
          orientador: estagio.orientador ?? '—',
          previsao: estagio.dataPrevisaoEncerramento ?? '',
        }))
        .sort((a, b) => b.diasAtraso - a.diasAtraso),
    [atrasados],
  )

  const stats = useMemo(() => {
    const total = filteredEstagios.length
    return {
      atrasados: atrasados.length,
      finalizados: contagem.finalizado,
      futuros: contagem.futuro,
      noPrazo: contagem.no_prazo,
      percentualAtrasados: total > 0 ? (atrasados.length / total) * 100 : null,
      semPrevisao: contagem.sem_previsao,
      total,
    }
  }, [atrasados.length, contagem, filteredEstagios.length])

  const colunasAtrasados: Column<AtrasadoRow>[] = [
    {
      accessorKey: 'estagio.estudanteNome',
      cell: (row) => (
        <span className="text-xs font-medium">{row.estagio.estudanteNome ?? '—'}</span>
      ),
      exportAccessor: (row) => row.estagio.estudanteNome,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.estagio.estudanteNome ?? '',
      tooltip: 'Nome do estudante no relatório de estágios',
    },
    {
      accessorKey: 'curso',
      cell: (row) => (
        <span className="text-muted-foreground max-w-50 truncate text-xs">{row.curso}</span>
      ),
      className: 'max-w-50 truncate',
      exportAccessor: (row) => row.curso,
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.curso,
      tooltip: 'Curso registrado no relatório de estágios',
    },
    {
      accessorKey: 'estagio.tipo',
      cell: (row) => <span className="text-muted-foreground text-xs">{row.estagio.tipo}</span>,
      className: 'hidden md:table-cell text-muted-foreground',
      exportAccessor: (row) => row.estagio.tipo,
      header: 'Tipo',
      sortable: true,
      sortValue: (row) => row.estagio.tipo,
      tooltip: 'Tipo do estágio (Obrigatório ou Não Obrigatório)',
    },
    {
      accessorKey: 'estagio.situacao',
      cell: (row) => <SituacaoEstagioBadge situacao={row.estagio.situacao} />,
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => row.estagio.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.estagio.situacao,
      tooltip: 'Situação do estágio no relatório',
    },
    {
      accessorKey: 'orientador',
      cell: (row) => (
        <span className="text-muted-foreground max-w-40 truncate text-xs">{row.orientador}</span>
      ),
      className: 'hidden lg:table-cell max-w-40 truncate text-muted-foreground',
      exportAccessor: (row) => row.orientador,
      header: 'Orientador',
      sortable: true,
      sortValue: (row) => row.orientador,
      tooltip: 'Nome do orientador registrado no relatório (— quando vazio)',
    },
    {
      accessorKey: 'previsao',
      cell: (row) => (
        <span className="text-muted-foreground text-xs">{formatarDataBR(row.previsao)}</span>
      ),
      exportAccessor: (row) => row.previsao,
      exportType: 'date',
      header: 'Previsão Encerr.',
      sortable: true,
      sortValue: (row) => row.previsao,
      tooltip: 'Data prevista para o encerramento do estágio (vencida)',
    },
    {
      accessorKey: 'diasAtraso',
      cell: (row) => (
        <span className="font-medium text-red-600 tabular-nums dark:text-red-400">
          {formatNumber(row.diasAtraso)} dias
        </span>
      ),
      exportType: 'number',
      header: 'Dias em Atraso',
      sortable: true,
      sortValue: (row) => row.diasAtraso,
      tooltip: 'Dias entre a previsão de encerramento e hoje',
    },
  ]

  const colunasVencimentos: Column<VencimentoRow>[] = [
    {
      accessorKey: 'mes',
      cell: (row) => <span className="text-xs font-medium">{row.mes}</span>,
      exportAccessor: (row) => row.mes,
      header: 'Mês de Vencimento',
      sortable: true,
      sortValue: (row) => row.chave,
      tooltip: 'Mês da previsão de encerramento de estágios em dia (ainda por fechar)',
    },
    {
      accessorKey: 'vencimentos',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.vencimentos)}</span>,
      exportType: 'number',
      header: 'Vencimentos',
      sortable: true,
      sortValue: (row) => row.vencimentos,
      tooltip: 'Estágios em dia com previsão de encerramento no mês',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(colunasAtrasados),
    data: atrasadosRows,
    reportKey: 'estagios-atrasos',
    title: 'Estágios Atrasados',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={CalendarClock}
        tab="estagios"
        title="Nenhum estágio encontrado"
      />
    )
  }

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatsCard
            description={
              stats.percentualAtrasados != null
                ? `${formatPercentValue(stats.percentualAtrasados, 1)} dos estágios`
                : undefined
            }
            icon={CalendarClock}
            title="Atrasados"
            tooltip="Estágios em andamento com a previsão de encerramento vencida"
            value={stats.atrasados}
            variant="red"
          />
          <StatsCard
            description="Entre previsão vencida e hoje"
            icon={Timer}
            title="Atraso Médio"
            tooltip="Dias médios de atraso dos estágios atrasados (só em andamento)"
            value={diasAtrasoMedio != null ? `${formatNumber(diasAtrasoMedio)} dias` : '—'}
            variant="amber"
          />
          <StatsCard
            description="Em andamento com previsão vigente"
            icon={CheckCircle2}
            title="No Prazo"
            tooltip="Estágios em andamento cuja previsão de encerramento ainda não venceu"
            value={stats.noPrazo}
            variant="emerald"
          />
          <StatsCard
            description={`${formatPercent(stats.finalizados, stats.total)} do total`}
            icon={CalendarCheck}
            title="Finalizados"
            tooltip="Estágios com data de fechamento registrada, no prazo ou com atraso"
            value={stats.finalizados}
            variant="default"
          />
          <StatsCard
            description={`${formatPercent(stats.semPrevisao, stats.total)} do total`}
            icon={FileQuestion}
            title="Sem previsão"
            tooltip="Estágios em andamento sem previsão de encerramento — não há como avaliar o prazo"
            value={stats.semPrevisao}
            variant="violet"
          />
          <StatsCard
            description={`Início futuro · ${formatPercent(stats.futuros, stats.total)} do total`}
            icon={CalendarPlus}
            title="Futuros"
            tooltip="Estágios com data de início no futuro (ainda não começaram)"
            value={stats.futuros}
            variant="blue"
          />
        </div>
      </FadeIn>

      <FadeIn delay={60}>
        <div className="rounded-xl border p-4">
          <p className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
            <CalendarClock className="size-4" />
            Situação dos prazos
          </p>
          <EstagiosPrazo estagios={filteredEstagios} />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{ onChange: setCurso, options: cursoOptions, value: curso }}
          customFilters={[
            {
              allLabel: 'Todos os anos',
              icon: Calendar,
              label: 'Ano de início',
              onChange: (v) => setAno(v),
              options: anoOptions,
              placeholder: 'Ano de início',
              value: ano,
            },
            {
              allLabel: 'Todos os prazos',
              icon: CalendarClock,
              label: 'Prazo',
              onChange: (v) => setPrazo(v),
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
          hasActiveFilters={hasActiveFilters}
          onClear={limpar}
        />
      </FadeIn>

      <FadeIn delay={130}>
        <div className="rounded-xl border p-4">
          <p className="text-muted-foreground mb-3 flex items-center gap-2 text-sm font-medium">
            <CalendarPlus className="size-4" />
            Vencimentos futuros por mês
          </p>
          <DataTable
            columns={colunasVencimentos}
            data={vencimentos}
            emptyMessage="Nenhum vencimento futuro para os filtros aplicados."
            keyExtractor={(row) => row.chave}
            pageSize={6}
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios-atrasos"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn delay={180}>
        <DataTable
          columns={colunasAtrasados}
          data={atrasadosRows}
          emptyMessage="Nenhum estágio atrasado para os filtros aplicados."
          keyExtractor={(row) => row.estagio.id}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}

/** Formata uma data ISO (YYYY-MM-DD) para o padrão pt-BR. */
function formatarDataBR(value: string): string {
  if (!value) return '—'
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR')
}

/** Data local de hoje (comparação com `new Date(ano, mes, 15)`). */
function hojeData(): Date {
  const [ano, mes, dia] = hojeISO().split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

/** Rótulo curto de mês, ex.: "nov/25". */
function rotuloMes(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  if (!ano || !mes) return chave
  return `${NOMES_MES[mes - 1] ?? '?'}/${String(ano % 100)}`
}
