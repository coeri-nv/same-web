'use client'

import {
  Activity,
  BarChart3,
  Calendar,
  CalendarClock,
  Clock,
  FileQuestion,
  GraduationCap,
  Layers,
  Tag,
} from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useEstagiosFiltros } from '@/hooks/use-estagios-filtros'
import { useExport } from '@/hooks/use-export'
import { mediaArredondada, PRAZO_FILTER_OPTIONS } from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercent, formatPercentValue } from '@/lib/utils'

interface EstagiosCargasProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

/** Critérios das faixas de carga horária (horas). */
const FAIXAS: Array<{ limiteMaximo: number; rotulo: string }> = [
  { limiteMaximo: 199, rotulo: 'Até 199h' },
  { limiteMaximo: 299, rotulo: '200h – 299h' },
  { limiteMaximo: 399, rotulo: '300h – 399h' },
  { limiteMaximo: 499, rotulo: '400h – 499h' },
  { limiteMaximo: Number.POSITIVE_INFINITY, rotulo: '500h ou mais' },
]

interface FaixaData {
  cargaMedia: null | number
  /** Chave de ordenação da faixa */
  chave: number
  estagios: number
  naoObrigatarios: number
  obrigatarios: number
  percentual: number
  rotulo: string
}

/**
 * Aba "Faixas de Carga Horária": distribuição dos estágios por faixa
 * de carga horária, cruzada com o tipo do estágio.
 */
export function EstagiosCargas({ estagios, onRefresh, refreshing }: EstagiosCargasProps) {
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

  const data = useMemo<FaixaData[]>(() => {
    const contagens = new Map<
      number,
      { cargas: number[]; naoObrigatarios: number; obrigatarios: number }
    >()
    for (const faixa of FAIXAS) {
      contagens.set(faixa.limiteMaximo, { cargas: [], naoObrigatarios: 0, obrigatarios: 0 })
    }

    const total = filteredEstagios.length

    for (const estagio of filteredEstagios) {
      const carga = estagio.cargaHoraria
      if (carga == null) continue
      const faixa = FAIXAS.find((f) => carga <= f.limiteMaximo) ?? FAIXAS[FAIXAS.length - 1]
      const entry = contagens.get(faixa.limiteMaximo)
      if (!entry) continue
      entry.cargas.push(carga)
      if (estagio.tipo === 'Obrigatório') entry.obrigatarios++
      else entry.naoObrigatarios++
    }

    return FAIXAS.map((faixa, index) => {
      const entry = contagens.get(faixa.limiteMaximo)
      const estagiosFaixa = entry?.cargas.length ?? 0
      return {
        cargaMedia: mediaArredondada(entry?.cargas ?? []),
        chave: index,
        estagios: estagiosFaixa,
        naoObrigatarios: entry?.naoObrigatarios ?? 0,
        obrigatarios: entry?.obrigatarios ?? 0,
        percentual: total > 0 ? (estagiosFaixa / total) * 100 : 0,
        rotulo: faixa.rotulo,
      }
    })
  }, [filteredEstagios])

  const stats = useMemo(() => {
    const cargas: number[] = []
    let semCarga = 0
    for (const estagio of filteredEstagios) {
      if (estagio.cargaHoraria != null) cargas.push(estagio.cargaHoraria)
      else semCarga++
    }
    const totalComCarga = cargas.length
    const dominante = data.reduce<FaixaData | null>(
      (melhor, linha) => (melhor == null || linha.estagios > melhor.estagios ? linha : melhor),
      null,
    )
    return {
      cargaMedia: mediaArredondada(cargas),
      dominante,
      semCarga,
      totalComCarga,
    }
  }, [data, filteredEstagios])

  const columns: Column<FaixaData>[] = [
    {
      accessorKey: 'rotulo',
      cell: (row) => <span className="text-xs font-medium">{row.rotulo}</span>,
      exportAccessor: (row) => row.rotulo,
      header: 'Faixa',
      sortable: true,
      sortValue: (row) => row.chave,
      tooltip: 'Intervalo de carga horária dos estágios',
    },
    {
      accessorKey: 'estagios',
      cell: (row) => <span className="font-medium tabular-nums">{formatNumber(row.estagios)}</span>,
      exportType: 'number',
      header: 'Estágios',
      sortable: true,
      sortValue: (row) => row.estagios,
      tooltip: 'Quantidade de estágios com carga horária na faixa',
    },
    {
      accessorKey: 'percentual',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">
          {formatPercentValue(row.percentual, 1)}
        </span>
      ),
      exportAccessor: (row) => row.percentual,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Distribuição',
      sortable: true,
      sortValue: (row) => row.percentual,
      tooltip: `Participação da faixa nos estágios que informam carga horária (${formatNumber(stats.totalComCarga)})`,
    },
    {
      accessorKey: 'obrigatarios',
      cell: (row) => <span className="text-muted-foreground tabular-nums">{row.obrigatarios}</span>,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Obrigatórios',
      sortable: true,
      sortValue: (row) => row.obrigatarios,
      tooltip: 'Estágios do tipo Obrigatório na faixa',
    },
    {
      accessorKey: 'naoObrigatarios',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">{row.naoObrigatarios}</span>
      ),
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Não Obrigatórios',
      sortable: true,
      sortValue: (row) => row.naoObrigatarios,
      tooltip: 'Estágios do tipo Não Obrigatório na faixa',
    },
    {
      accessorKey: 'cargaMedia',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">
          {row.cargaMedia != null ? `${row.cargaMedia}h` : '—'}
        </span>
      ),
      className: 'hidden md:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Carga Média',
      sortable: true,
      sortValue: (row) => row.cargaMedia ?? -1,
      tooltip: 'Carga horária média dentro da faixa',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data,
    reportKey: 'estagios-cargas',
    title: 'Estágios por Faixa de Carga Horária',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={BarChart3}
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
            description="Estágios com carga horária informada"
            icon={Clock}
            title="Com Carga Informada"
            tooltip="Quantidade de estágios que informam o campo de carga horária"
            value={stats.totalComCarga}
            variant="blue"
          />
          <StatsCard
            description="Relatório sem carga horária"
            icon={FileQuestion}
            title="Sem Carga Informada"
            tooltip="Estágios sem o campo de carga horária preenchido na origem"
            value={stats.semCarga}
            variant="amber"
          />
          <StatsCard
            description="Dos estágios com carga"
            icon={Clock}
            title="Carga Horária Média"
            tooltip="Carga horária média dos estágios que informam o campo"
            value={stats.cargaMedia != null ? `${stats.cargaMedia}h` : '—'}
          />
          <StatsCard
            description={
              stats.dominante != null
                ? `${formatPercent(stats.dominante.estagios, Math.max(stats.totalComCarga, 1))} dos estágios com carga`
                : undefined
            }
            icon={Layers}
            title="Faixa Predominante"
            tooltip="Faixa de carga horária com mais estágios"
            value={stats.dominante?.rotulo ?? '—'}
            variant="violet"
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

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios-cargas"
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
          emptyMessage="Nenhum estágio com carga horária para os filtros aplicados."
          keyExtractor={(row) => row.chave}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}
