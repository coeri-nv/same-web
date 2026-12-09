'use client'

import {
  Activity,
  Calendar,
  CalendarClock,
  ClipboardList,
  GraduationCap,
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
  getRotuloPrazo,
  PRAZO_FILTER_OPTIONS,
  textoEstagiosForaPlanosPendentes,
  tipoIgnoradoOrientadoresConvenios,
} from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber } from '@/lib/utils'

interface EstagiosOrientadoresProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

interface OrientadorData {
  atrasados: number
  cargaTotal: null | number
  finalizados: number
  nome: string
  planosPendentes: number
  total: number
}

const SEM_ORIENTADOR = 'Sem orientador'

/**
 * Aba "Orientadores": carga de trabalho e pendências por orientador —
 * orientandos ativos, atrasados e planos de atividades não lançados.
 */
export function EstagiosOrientadores({
  estagios,
  onRefresh,
  refreshing,
}: EstagiosOrientadoresProps) {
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

  // Equiparações e convalidações entram nesta aba, mas não na contagem de
  // planos pendentes (ver ObservationCard)
  const foraPlanosPendentes = useMemo(
    () =>
      filteredEstagios.filter((estagio) => tipoIgnoradoOrientadoresConvenios(estagio.tipo)).length,
    [filteredEstagios],
  )

  const data = useMemo<OrientadorData[]>(() => {
    const map = new Map<
      string,
      {
        atrasados: number
        cargas: number[]
        finalizados: number
        planosPendentes: number
        total: number
      }
    >()

    for (const estagio of filteredEstagios) {
      const nome = estagio.orientador?.trim() || SEM_ORIENTADOR
      const entry = map.get(nome) ?? {
        atrasados: 0,
        cargas: [],
        finalizados: 0,
        planosPendentes: 0,
        total: 0,
      }

      entry.total++
      if (estagio.dataFechamento) entry.finalizados++
      if (getRotuloPrazo(estagio) === 'Atrasado') entry.atrasados++
      // Equiparação e Convalidação não somam em planos pendentes
      if (estagio.planoAtividades === false && !tipoIgnoradoOrientadoresConvenios(estagio.tipo))
        entry.planosPendentes++
      if (estagio.cargaHoraria != null) entry.cargas.push(estagio.cargaHoraria)

      map.set(nome, entry)
    }

    return [...map.entries()]
      .map(([nome, entry]) => ({
        atrasados: entry.atrasados,
        cargaTotal: entry.cargas.length > 0 ? entry.cargas.reduce((acc, v) => acc + v, 0) : null,
        finalizados: entry.finalizados,
        nome,
        planosPendentes: entry.planosPendentes,
        total: entry.total,
      }))
      .sort(
        (a, b) =>
          b.total - a.total || b.atrasados - a.atrasados || a.nome.localeCompare(b.nome, 'pt-BR'),
      )
  }, [filteredEstagios])

  const stats = useMemo(() => {
    const comAtrasados = data.filter((o) => o.atrasados > 0).length
    const todosAtivos = data.filter((o) => o.total > o.finalizados).length
    const planosPendentes = data.reduce((acc, o) => acc + o.planosPendentes, 0)
    const totalOrientandos = data.reduce((acc, o) => acc + o.total, 0)
    const totalFinalizados = data.reduce((acc, o) => acc + o.finalizados, 0)
    return { comAtrasados, planosPendentes, todosAtivos, totalFinalizados, totalOrientandos }
  }, [data])

  const columns: Column<OrientadorData>[] = [
    {
      accessorKey: 'nome',
      cell: (row) => <span className="text-xs font-medium">{row.nome}</span>,
      className: 'max-w-56 truncate',
      exportAccessor: (row) => row.nome,
      header: 'Orientador',
      sortable: true,
      sortValue: (row) => row.nome,
      tooltip: 'Nome do orientador registrado no relatório (— quando vazio)',
    },
    {
      accessorKey: 'total',
      cell: (row) => <span className="font-medium tabular-nums">{formatNumber(row.total)}</span>,
      exportType: 'number',
      header: 'Orientandos',
      sortable: true,
      sortValue: (row) => row.total,
      tooltip: 'Quantidade de estágios orientados (registros no relatório)',
    },
    {
      accessorKey: 'finalizados',
      cell: (row) => <span className="text-muted-foreground tabular-nums">{row.finalizados}</span>,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportType: 'number',
      header: 'Finalizados',
      sortable: true,
      sortValue: (row) => row.finalizados,
      tooltip: 'Estágios orientados com fechamento registrado',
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
      tooltip: 'Estágios orientados em andamento com previsão vencida',
    },
    {
      accessorKey: 'planosPendentes',
      cell: (row) => <PlanosPendentesCell count={row.planosPendentes} />,
      exportType: 'number',
      header: 'Planos Pendentes',
      sortable: true,
      sortValue: (row) => row.planosPendentes,
      tooltip:
        'Estágios orientados com plano de atividades como “Não” no relatório (equiparação e convalidação não somam)',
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
      header: 'Carga Total Orientada',
      sortable: true,
      sortValue: (row) => row.cargaTotal ?? -1,
      tooltip: 'Soma das cargas horárias dos estágios orientados que informam o campo',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data,
    reportKey: 'estagios-orientadores',
    title: 'Estágios por Orientador',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={GraduationCap}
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
            Estágios do tipo <strong>Equiparação</strong> e <strong>Convalidação</strong> aparecem
            nesta aba, mas <strong>não somam</strong> na contagem de{' '}
            <strong>Planos Pendentes</strong>, pois não são acompanhados por plano de atividades.
          </p>
          <p>{textoEstagiosForaPlanosPendentes(foraPlanosPendentes)}</p>
        </ObservationCard>
      </FadeIn>

      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description={`${formatNumber(stats.totalOrientandos)} orientandos no total`}
            icon={GraduationCap}
            title="Total de Orientadores"
            tooltip="Quantidade de orientadores distintos no relatório (sem orientador conta como um)"
            value={data.length}
            variant="violet"
          />
          <StatsCard
            description={`${formatNumber(stats.totalOrientandos - stats.totalFinalizados)} estágios em andamento`}
            icon={Users}
            title="Orientadores Ativos"
            tooltip="Orientadores com ao menos um estágio ainda em andamento"
            value={stats.todosAtivos}
            variant="blue"
          />
          <StatsCard
            description="Orientadores com atrasos"
            icon={CalendarClock}
            title="Orientadores com Atrasados"
            tooltip="Orientadores com ao menos um estágio em andamento com previsão vencida"
            value={stats.comAtrasados}
            variant="red"
          />
          <StatsCard
            description="Plano de atividades = “Não”"
            icon={ClipboardList}
            title="Planos Pendentes"
            tooltip="Total de estágios com plano de atividades não lançado no relatório (equiparação e convalidação não somam)"
            value={stats.planosPendentes}
            variant="amber"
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
            fileName="estagios-orientadores"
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
          keyExtractor={(row) => row.nome}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}

/** Realce simples para contagem de planos pendentes. */
function PlanosPendentesCell({ count }: { count: number }) {
  if (count === 0) {
    return <span className="text-muted-foreground tabular-nums">0</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums dark:bg-amber-900/30 dark:text-amber-400">
        {count}
      </span>
    </span>
  )
}
