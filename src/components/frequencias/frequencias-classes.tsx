'use client'

import { AlertTriangle, Users } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { ReprovadosCell } from '@/components/frequencias/reprovados-cell'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useExport } from '@/hooks/use-export'
import { useFrequenciasFiltrosCascata } from '@/hooks/use-frequencias-filtros-cascata'
import { useFrequenciasFiltrosComuns } from '@/hooks/use-frequencias-filtros-comuns'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import {
  countReprovadoPorFaltaPorChave,
  FALTAS_LIMIT_PERCENT,
  isReprovadoPorFalta,
} from '@/lib/frequencias'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface ClasseData {
  classe: string
  /** Média do percentual de faltas no período (exibição) */
  mediaPercentual: number
  /** Média do percentual de faltas acumulado total — base para a regra de reprovação */
  mediaPercentualTotal: number
  registros: number
  /** Disciplinas reprovadas por falta dentro da classe */
  reprovados: number
}

interface FrequenciasClassesProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  onRefresh: () => Promise<void>
  refreshing: boolean
  students: Student[]
}

export function FrequenciasClasses({
  cursos,
  frequencias,
  onRefresh,
  refreshing,
  students,
}: FrequenciasClassesProps) {
  const {
    clearFiltrosComuns,
    cursoFilter,
    cursoOptions,
    filteredFrequencias,
    hasActiveFilters,
    matriculaPeriodMap,
    periodoFilter,
    setCursoFilter,
    setPeriodoFilter,
  } = useFrequenciasFiltrosComuns({ cursos, frequencias, students })

  const [situacaoFilter, setSituacaoFilter] = useQueryState(
    'situacao',
    parseAsString.withDefault('all'),
  )

  // Opções em cascata + sanitização automática (ver hook compartilhado): situação
  // e período mostram apenas valores que coexistem com o curso/período/situação
  // selecionados, e valores que deixaram de existir voltam para "Todas".
  const { periodoOptions, situacaoOptions } = useFrequenciasFiltrosCascata({
    curso: cursoFilter,
    frequencias,
    matriculaPeriodMap,
    periodo: periodoFilter,
    setPeriodo: setPeriodoFilter,
    setSituacao: setSituacaoFilter,
    situacao: situacaoFilter,
  })

  // Registros após curso/período (comuns) e situação UC (específico da aba)
  const dadosFiltrados = useMemo(() => {
    return situacaoFilter === 'all'
      ? filteredFrequencias
      : filteredFrequencias.filter((f) => f.situacaoUC === situacaoFilter)
  }, [filteredFrequencias, situacaoFilter])

  const data = useMemo<ClasseData[]>(() => {
    const map = new Map<
      string,
      { registros: number; somaPercentual: number; somaPercentualTotal: number }
    >()

    for (const f of dadosFiltrados) {
      const classe = f.classe ?? 'Sem classe'
      const entry = map.get(classe) ?? {
        registros: 0,
        somaPercentual: 0,
        somaPercentualTotal: 0,
      }
      entry.registros += 1
      entry.somaPercentual += f.percentualFaltasNoPeriodo ?? 0
      entry.somaPercentualTotal += f.percentualFaltasTotal ?? 0
      map.set(classe, entry)
    }

    const reprovadosPorClasse = countReprovadoPorFaltaPorChave(
      dadosFiltrados,
      (f) => f.classe ?? 'Sem classe',
    )

    return [...map.entries()]
      .map(([classe, entry]) => ({
        classe,
        mediaPercentual:
          entry.registros > 0 ? Number((entry.somaPercentual / entry.registros).toFixed(1)) : 0,
        mediaPercentualTotal:
          entry.registros > 0
            ? Number((entry.somaPercentualTotal / entry.registros).toFixed(1))
            : 0,
        registros: entry.registros,
        reprovados: reprovadosPorClasse.get(classe) ?? 0,
      }))
      .sort((a, b) => b.mediaPercentualTotal - a.mediaPercentualTotal)
  }, [dadosFiltrados])

  const stats = useMemo(() => {
    const totalClasses = data.length
    const classesRisco = data.filter((t) => isReprovadoPorFalta(t.mediaPercentualTotal)).length
    const totalRegistros = data.reduce((acc, t) => acc + t.registros, 0)
    const reprovados = data.reduce((acc, t) => acc + t.reprovados, 0)
    return { classesRisco, reprovados, totalClasses, totalRegistros }
  }, [data])

  const columns: Column<ClasseData>[] = [
    {
      accessorKey: 'classe',
      cell: (row) => <span className="font-mono font-medium">{row.classe}</span>,
      header: 'Classe',
      sortable: true,
      sortValue: (row) => row.classe,
      tooltip: 'Classe da disciplina',
    },
    {
      accessorKey: 'registros',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.registros)}</span>,
      exportType: 'number',
      header: 'Registros',
      sortable: true,
      sortValue: (row) => row.registros,
      tooltip: 'Quantidade de registros de frequência da classe',
    },
    {
      accessorKey: 'reprovados',
      cell: (row) => <ReprovadosCell count={row.reprovados} />,
      className: 'hidden sm:table-cell',
      exportType: 'number',
      header: 'Reprovados',
      sortable: true,
      sortValue: (row) => row.reprovados,
      tooltip: `Registros desta classe com mais de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas — reprovados por frequência (25% exato não reprova)`,
    },
    {
      accessorKey: 'mediaPercentual',
      cell: (row) => (
        <span className="text-muted-foreground tabular-nums">
          {formatPercentValue(row.mediaPercentual, 1)}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Média % Período',
      sortable: true,
      sortValue: (row) => row.mediaPercentual,
      tooltip: 'Média do percentual de faltas no período da classe',
    },
    {
      accessorKey: 'mediaPercentualTotal',
      cell: (row) => (
        <span className="tabular-nums">{formatPercentValue(row.mediaPercentualTotal, 1)}</span>
      ),
      className: 'hidden md:table-cell',
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Média % Total',
      sortable: true,
      sortValue: (row) => row.mediaPercentualTotal,
      tooltip: `Média do percentual de faltas acumulado (total) dos registros da classe — indicador agregado; a reprovação por frequência é avaliada por registro (${FALTAS_LIMIT_PERCENT}% exato não reprova)`,
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data,
    reportKey: 'frequencias-classes',
    title: 'Classes',
  })

  if (frequencias.length === 0) {
    return (
      <ImportEmptyState
        description="Nenhuma frequência encontrada para exibir o panorama por classe."
        icon={Users}
        tab="frequencias"
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="space-y-6">
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description="Classes com frequência registrada"
            icon={Users}
            title="Total de Classes"
            tooltip="Quantidade de classes com registros de frequência"
            value={stats.totalClasses}
            variant="blue"
          />
          <StatsCard
            description="Registros de frequência no total"
            icon={Users}
            title="Total de Registros"
            tooltip="Quantidade total de registros distribuídos entre as classes"
            value={stats.totalRegistros}
            variant="violet"
          />
          <StatsCard
            description={`Média de faltas acima de ${FALTAS_LIMIT_PERCENT}%`}
            icon={AlertTriangle}
            title="Classes em Risco"
            tooltip={`Classes cuja média de faltas acumulada (total) ultrapassa ${FALTAS_LIMIT_PERCENT}% — indicador agregado; a reprovação por frequência é avaliada por registro (25% exato não reprova)`}
            value={stats.classesRisco}
            variant="amber"
          />
          <StatsCard
            description="Disciplinas reprovadas por frequência no total"
            icon={AlertTriangle}
            title="Reprovados por Frequência"
            tooltip={`Total de disciplinas (registros) reprovadas por frequência em todas as classes — mais de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas (25% exato não reprova)`}
            value={stats.reprovados}
            variant="red"
          />
        </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{ onChange: setCursoFilter, options: cursoOptions, value: cursoFilter }}
          customFilters={[
            {
              allLabel: 'Todas as situações',
              icon: AlertTriangle,
              label: 'Situação UC',
              onChange: setSituacaoFilter,
              options: situacaoOptions,
              placeholder: 'Situação',
              value: situacaoFilter,
            },
          ]}
          hasActiveFilters={hasActiveFilters || situacaoFilter !== 'all'}
          onClear={() => {
            clearFiltrosComuns()
            setSituacaoFilter('all')
          }}
          periodFilter={{
            onChange: setPeriodoFilter,
            options: periodoOptions,
            value: periodoFilter,
          }}
        />
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="frequencias-classes"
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
          keyExtractor={(row) => row.classe}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}
