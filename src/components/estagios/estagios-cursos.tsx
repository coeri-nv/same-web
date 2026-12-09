'use client'

import {
  Activity,
  BookOpen,
  Calendar,
  CalendarClock,
  GraduationCap,
  Hourglass,
  Tag,
} from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EstagiosPorCurso } from '@/components/charts/estagios-por-curso'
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
} from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface CursoData {
  atrasados: number
  cargaMedia: null | number
  curso: string
  duracaoMediaDias: null | number
  emAndamento: number
  finalizados: number
  futuros: number
  obrigatarios: number
  total: number
}

interface EstagiosCursosProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

/** Aba "Cursos": agregação por curso do relatório de estágios. */
export function EstagiosCursos({ estagios, onRefresh, refreshing }: EstagiosCursosProps) {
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

  const data = useMemo<CursoData[]>(() => {
    const map = new Map<
      string,
      {
        atrasados: number
        cargas: number[]
        duracoes: number[]
        emAndamento: number
        finalizados: number
        futuros: number
        obrigatarios: number
        total: number
      }
    >()

    for (const estagio of filteredEstagios) {
      const cursoNome = identificadorCurso(estagio)
      const entry = map.get(cursoNome) ?? {
        atrasados: 0,
        cargas: [],
        duracoes: [],
        emAndamento: 0,
        finalizados: 0,
        futuros: 0,
        obrigatarios: 0,
        total: 0,
      }

      entry.total++
      if (estagio.dataFechamento) entry.finalizados++
      else entry.emAndamento++
      if (estagio.tipo === 'Obrigatório') entry.obrigatarios++

      const rotuloPrazo = getRotuloPrazo(estagio)
      if (rotuloPrazo === 'Atrasado') entry.atrasados++
      else if (rotuloPrazo === 'Futuro') entry.futuros++

      if (estagio.cargaHoraria != null) entry.cargas.push(estagio.cargaHoraria)

      const duracao = duracaoEstagioDias(estagio)
      if (duracao != null) entry.duracoes.push(duracao)

      map.set(cursoNome, entry)
    }

    return [...map.entries()]
      .map(([cursoNome, entry]) => ({
        atrasados: entry.atrasados,
        cargaMedia: mediaArredondada(entry.cargas),
        curso: cursoNome,
        duracaoMediaDias: mediaArredondada(entry.duracoes),
        emAndamento: entry.emAndamento,
        finalizados: entry.finalizados,
        futuros: entry.futuros,
        obrigatarios: entry.obrigatarios,
        total: entry.total,
      }))
      .sort((a, b) => b.total - a.total || a.curso.localeCompare(b.curso, 'pt-BR'))
  }, [filteredEstagios])

  const stats = useMemo(() => {
    const cursosComAtrasados = data.filter((c) => c.atrasados > 0).length
    let totalAtrasados = 0
    let totalEstagios = 0
    for (const cursoData of data) {
      totalAtrasados += cursoData.atrasados
      totalEstagios += cursoData.total
    }
    const duracoes: number[] = []
    const cargas: number[] = []
    for (const estagio of filteredEstagios) {
      const duracao = duracaoEstagioDias(estagio)
      if (duracao != null) duracoes.push(duracao)
      if (estagio.cargaHoraria != null) cargas.push(estagio.cargaHoraria)
    }
    return {
      cargaMedia: mediaArredondada(cargas),
      cursosComAtrasados,
      duracaoMedia: mediaArredondada(duracoes),
      percentualAtrasados: totalEstagios > 0 ? (totalAtrasados / totalEstagios) * 100 : null,
      totalCursos: data.length,
      totalEstagios,
    }
  }, [data, filteredEstagios])

  const columns: Column<CursoData>[] = [
    {
      accessorKey: 'curso',
      cell: (row) => (
        <span className="text-muted-foreground max-w-60 truncate text-xs font-medium">
          {row.curso}
        </span>
      ),
      className: 'max-w-60 truncate',
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.curso,
      tooltip: 'Curso registrado no relatório de estágios',
    },
    {
      accessorKey: 'total',
      cell: (row) => <span className="font-medium tabular-nums">{formatNumber(row.total)}</span>,
      exportType: 'number',
      header: 'Estágios',
      sortable: true,
      sortValue: (row) => row.total,
      tooltip: 'Quantidade de estágios do curso',
    },
    {
      accessorKey: 'emAndamento',
      cell: (row) => <span className="text-muted-foreground tabular-nums">{row.emAndamento}</span>,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Em Andamento',
      sortable: true,
      sortValue: (row) => row.emAndamento,
      tooltip: 'Estágios do curso ainda sem data de fechamento',
    },
    {
      accessorKey: 'finalizados',
      cell: (row) => <span className="text-muted-foreground tabular-nums">{row.finalizados}</span>,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Finalizados',
      sortable: true,
      sortValue: (row) => row.finalizados,
      tooltip: 'Estágios do curso com data de fechamento registrada',
    },
    {
      accessorKey: 'atrasados',
      cell: (row) => (
        <span
          className={
            row.atrasados > 0
              ? 'font-medium text-red-600 tabular-nums dark:text-red-400'
              : 'text-muted-foreground tabular-nums'
          }
        >
          {row.atrasados}
        </span>
      ),
      exportType: 'number',
      header: 'Atrasados',
      sortable: true,
      sortValue: (row) => row.atrasados,
      tooltip: 'Estágios do curso em andamento com previsão de encerramento vencida',
    },
    {
      accessorKey: 'futuros',
      cell: (row) => <span className="text-muted-foreground tabular-nums">{row.futuros}</span>,
      className: 'hidden lg:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Futuros',
      sortable: true,
      sortValue: (row) => row.futuros,
      tooltip: 'Estágios do curso com data de início no futuro',
    },
    {
      accessorKey: 'obrigatarios',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">
          {row.total > 0 ? formatPercentValue((row.obrigatarios / row.total) * 100, 0) : '—'}
        </span>
      ),
      className: 'hidden lg:table-cell text-muted-foreground',
      exportAccessor: (row) => (row.total > 0 ? (row.obrigatarios / row.total) * 100 : null),
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Obrigatórios',
      sortable: true,
      sortValue: (row) => (row.total > 0 ? row.obrigatarios / row.total : 0),
      tooltip: 'Percentual de estágios do tipo Obrigatório no curso',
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
      tooltip: 'Carga horária média dos estágios do curso que informam o campo',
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
      className: 'hidden md:table-cell text-muted-foreground',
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
    reportKey: 'estagios-cursos',
    title: 'Estágios por Curso',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={BookOpen}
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
            description={`${formatNumber(stats.totalEstagios)} estágios distribuídos`}
            icon={BookOpen}
            title="Total de Cursos"
            tooltip="Quantidade de cursos distintos no relatório de estágios"
            value={stats.totalCursos}
            variant="blue"
          />
          <StatsCard
            description={
              stats.percentualAtrasados != null
                ? `${formatPercentValue(stats.percentualAtrasados, 1)} dos estágios`
                : undefined
            }
            icon={CalendarClock}
            title="Cursos com Atrasados"
            tooltip="Cursos com ao menos um estágio em andamento com previsão de encerramento vencida"
            value={stats.cursosComAtrasados}
            variant="red"
          />
          <StatsCard
            description="Início → fechamento/previsão"
            icon={Hourglass}
            title="Duração Média"
            tooltip="Duração média geral em dias dos estágios com datas calculáveis"
            value={stats.duracaoMedia != null ? `${formatNumber(stats.duracaoMedia)} dias` : '—'}
            variant="amber"
          />
          <StatsCard
            description="Estágios que informam carga horária"
            icon={GraduationCap}
            title="Carga Horária Média"
            tooltip="Carga horária média geral dos estágios que informam o campo"
            value={stats.cargaMedia != null ? `${stats.cargaMedia}h` : '—'}
          />
        </div>
      </FadeIn>

      <FadeIn delay={60}>
        <div className="rounded-xl border p-4">
          <p className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
            <Activity className="size-4" />
            Estágios por curso
          </p>
          <EstagiosPorCurso estagios={filteredEstagios} />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          customFilters={[
            {
              allLabel: 'Todos os cursos',
              icon: BookOpen,
              label: 'Curso',
              onChange: (v) => setCurso(v),
              options: cursoOptions,
              placeholder: 'Curso',
              value: curso,
            },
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
            fileName="estagios-cursos"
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
          keyExtractor={(row) => row.curso}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}
