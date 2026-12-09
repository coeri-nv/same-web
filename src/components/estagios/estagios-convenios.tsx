'use client'

import {
  Activity,
  Building2,
  Calendar,
  CalendarClock,
  GraduationCap,
  Hourglass,
  Tag,
  Users,
} from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { ObservationCard } from '@/components/observation-card'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useEstagiosFiltros } from '@/hooks/use-estagios-filtros'
import { useExport } from '@/hooks/use-export'
import {
  duracaoEstagioDias,
  getRotuloPrazo,
  identificadorCurso,
  mediaArredondada,
  PRAZO_FILTER_OPTIONS,
  textoEstagiosRemovidos,
  tipoIgnoradoOrientadoresConvenios,
} from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface ConvenioData {
  cargaTotal: null | number
  convenio: string
  cursosAtendidos: number
  duracaoMediaDias: null | number
  emAndamento: number
  estagios: number
  percentualAtrasados: number
}

interface EstagiosConveniosProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

const SEM_CONVENIO = 'Sem convênio'

/**
 * Aba "Convênios": visão da empresa parceira — número de estágios, carga
 * total, duração média e percentual de atrasados por convênio.
 */
export function EstagiosConvenios({ estagios, onRefresh, refreshing }: EstagiosConveniosProps) {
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

  // Equiparações e convalidações ficam fora desta aba (ver ObservationCard)
  const estagiosElegiveis = useMemo(
    () => filteredEstagios.filter((estagio) => !tipoIgnoradoOrientadoresConvenios(estagio.tipo)),
    [filteredEstagios],
  )
  const removidos = filteredEstagios.length - estagiosElegiveis.length

  const data = useMemo<ConvenioData[]>(() => {
    const map = new Map<
      string,
      {
        atrasados: number
        cargaTotal: number
        cursos: Set<string>
        duracoes: number[]
        estagios: number
        semFechamento: number
      }
    >()

    for (const estagio of estagiosElegiveis) {
      const convenio = estagio.convenio?.trim() || SEM_CONVENIO
      const entry = map.get(convenio) ?? {
        atrasados: 0,
        cargaTotal: 0,
        cursos: new Set<string>(),
        duracoes: [] as number[],
        estagios: 0,
        semFechamento: 0,
      }

      entry.estagios++
      entry.cursos.add(identificadorCurso(estagio))
      if (getRotuloPrazo(estagio) === 'Atrasado') entry.atrasados++
      if (!estagio.dataFechamento) entry.semFechamento++
      if (estagio.cargaHoraria != null) entry.cargaTotal += estagio.cargaHoraria

      const duracao = duracaoEstagioDias(estagio)
      if (duracao != null) entry.duracoes.push(duracao)

      map.set(convenio, entry)
    }

    return [...map.entries()]
      .map(([convenio, entry]) => ({
        cargaTotal: entry.cargaTotal > 0 ? entry.cargaTotal : null,
        convenio,
        cursosAtendidos: entry.cursos.size,
        duracaoMediaDias: mediaArredondada(entry.duracoes),
        emAndamento: entry.semFechamento,
        estagios: entry.estagios,
        percentualAtrasados: entry.estagios > 0 ? (entry.atrasados / entry.estagios) * 100 : 0,
      }))
      .sort(
        (a, b) =>
          b.estagios - a.estagios ||
          b.percentualAtrasados - a.percentualAtrasados ||
          a.convenio.localeCompare(b.convenio, 'pt-BR'),
      )
  }, [estagiosElegiveis])

  const stats = useMemo(() => {
    const semConvenioData = data.find((c) => c.convenio === SEM_CONVENIO)
    const maiorParceiro = data.filter((c) => c.convenio !== SEM_CONVENIO)[0]
    let cargaTotal = 0
    for (const convenioData of data) {
      if (convenioData.convenio === SEM_CONVENIO) continue
      cargaTotal += convenioData.cargaTotal ?? 0
    }
    return {
      cargaTotal,
      maiorParceiroConvenio: maiorParceiro?.convenio ?? null,
      maiorParceiroEstagios: maiorParceiro?.estagios ?? null,
      semConvenio: semConvenioData?.estagios ?? 0,
    }
  }, [data])

  const columns: Column<ConvenioData>[] = [
    {
      accessorKey: 'convenio',
      cell: (row) => (
        <span
          className="text-xs font-medium"
          title={row.convenio === SEM_CONVENIO ? undefined : row.convenio}
        >
          {row.convenio}
        </span>
      ),
      className: 'max-w-72 truncate',
      exportAccessor: (row) => row.convenio,
      header: 'Convênio',
      sortable: true,
      sortValue: (row) => row.convenio,
      tooltip: 'Convênio registrado no relatório (— quando vazio)',
    },
    {
      accessorKey: 'estagios',
      cell: (row) => <span className="font-medium tabular-nums">{formatNumber(row.estagios)}</span>,
      exportType: 'number',
      header: 'Estágios',
      sortable: true,
      sortValue: (row) => row.estagios,
      tooltip: 'Quantidade de estágios registrados pelo convênio',
    },
    {
      accessorKey: 'emAndamento',
      cell: (row) => <span className="text-muted-foreground tabular-nums">{row.emAndamento}</span>,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Em Andamento',
      sortable: true,
      sortValue: (row) => row.emAndamento,
      tooltip: 'Estágios do convênio ainda sem data de fechamento',
    },
    {
      accessorKey: 'percentualAtrasados',
      cell: (row) => (
        <span
          className={
            row.percentualAtrasados > 0
              ? 'font-medium text-red-600 tabular-nums dark:text-red-400'
              : 'text-muted-foreground tabular-nums'
          }
        >
          {formatPercentValue(row.percentualAtrasados, 1)}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.percentualAtrasados,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Atrasados',
      sortable: true,
      sortValue: (row) => row.percentualAtrasados,
      tooltip: 'Percentual de estágios do convênio em atraso (previsão vencida sem fechamento)',
    },
    {
      accessorKey: 'cursosAtendidos',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">{row.cursosAtendidos}</span>
      ),
      className: 'hidden lg:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Cursos Atendidos',
      sortable: true,
      sortValue: (row) => row.cursosAtendidos,
      tooltip: 'Quantidade de cursos distintos atendidos pelo convênio',
    },
    {
      accessorKey: 'cargaTotal',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">
          {row.cargaTotal != null ? `${formatNumber(row.cargaTotal)}h` : '—'}
        </span>
      ),
      className: 'hidden md:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Carga Total',
      sortable: true,
      sortValue: (row) => row.cargaTotal ?? -1,
      tooltip: 'Soma das cargas horárias dos estágios do convênio que informam o campo',
    },
    {
      accessorKey: 'duracaoMediaDias',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">
          {row.duracaoMediaDias != null
            ? `${formatNumber(row.duracaoMediaDias)} dia${row.duracaoMediaDias !== 1 ? 's' : ''}`
            : '—'}
        </span>
      ),
      className: 'hidden lg:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Duração Média',
      sortable: true,
      sortValue: (row) => row.duracaoMediaDias ?? -1,
      tooltip:
        'Duração média em dias (início → fechamento ou previsão) dos estágios com datas calculáveis',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data,
    reportKey: 'estagios-convenios',
    title: 'Estágios por Convênio',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={Building2}
        tab="estagios"
        title="Nenhum estágio encontrado"
      />
    )
  }

  return (
    <div className="space-y-6">
      <FadeIn>
        <ObservationCard type="info">
          <p>
            Estágios do tipo <strong>Equiparação</strong> e <strong>Convalidação</strong> não
            aparecem nesta aba, pois não são vinculados a convênio. Eles continuam disponíveis nas
            outras abas.
          </p>
          <p>{textoEstagiosRemovidos(removidos)}</p>
        </ObservationCard>
      </FadeIn>

      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description={`${formatNumber(estagiosElegiveis.length)} estágios registrados`}
            icon={Building2}
            title="Total de Convênios"
            tooltip="Quantidade de convênios distintos no relatório (sem convênio conta como um)"
            value={data.length}
            variant="blue"
          />
          <StatsCard
            description={
              stats.maiorParceiroConvenio != null
                ? `${stats.maiorParceiroEstagios} estágio(s)`
                : undefined
            }
            icon={Users}
            title="Maior Parceiro"
            tooltip="Convênio com mais estágios registrados no relatório"
            value={stats.maiorParceiroConvenio ?? '—'}
            variant="violet"
          />
          <StatsCard
            description={`${formatNumber(stats.semConvenio)} estágio(s) sem convênio informado`}
            icon={CalendarClock}
            title="Não Informados"
            tooltip="Estágios sem convênio preenchido no relatório"
            value={stats.semConvenio}
            variant="amber"
          />
          <StatsCard
            description="Total dos convênios que informam carga"
            icon={Hourglass}
            title="Carga Horária Total"
            tooltip="Soma das cargas horárias dos estágios com convênio informado"
            value={stats.cargaTotal > 0 ? `${formatNumber(stats.cargaTotal)}h` : '—'}
          />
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
              options: opcoesCascata.tipo.filter(
                (opcao) => !tipoIgnoradoOrientadoresConvenios(opcao.value),
              ),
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

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios-convenios"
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
          keyExtractor={(row) => row.convenio}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}
