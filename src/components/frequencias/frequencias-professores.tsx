'use client'

import { AlertTriangle, BookOpen, GraduationCap, Users } from 'lucide-react'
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
import { countReprovadoPorFaltaPorChave } from '@/lib/frequencias'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface FrequenciasProfessoresProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  onRefresh: () => Promise<void>
  refreshing: boolean
  students: Student[]
}

interface ProfessorData {
  disciplinas: number
  mediaPercentual: number
  mediaPercentualTotal: number
  nome: string
  registros: number
  /** Disciplinas reprovadas por frequência ministradas pelo professor */
  reprovados: number
}

export function FrequenciasProfessores({
  cursos,
  frequencias,
  onRefresh,
  refreshing,
  students,
}: FrequenciasProfessoresProps) {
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

  const data = useMemo<ProfessorData[]>(() => {
    const map = new Map<
      string,
      {
        disciplinas: Set<string>
        registros: number
        somaPercentual: number
        somaPercentualTotal: number
      }
    >()

    for (const f of dadosFiltrados) {
      const entry = map.get(f.professor) ?? {
        disciplinas: new Set<string>(),
        registros: 0,
        somaPercentual: 0,
        somaPercentualTotal: 0,
      }
      entry.disciplinas.add(f.unidadeCurricular)
      entry.registros += 1
      entry.somaPercentual += f.percentualFaltasNoPeriodo ?? 0
      entry.somaPercentualTotal += f.percentualFaltasTotal ?? 0
      map.set(f.professor, entry)
    }

    const reprovadosPorProfessor = countReprovadoPorFaltaPorChave(
      dadosFiltrados,
      (f) => f.professor,
    )

    return [...map.entries()]
      .map(([nome, entry]) => ({
        disciplinas: entry.disciplinas.size,
        mediaPercentual:
          entry.registros > 0 ? Number((entry.somaPercentual / entry.registros).toFixed(1)) : 0,
        mediaPercentualTotal:
          entry.registros > 0
            ? Number((entry.somaPercentualTotal / entry.registros).toFixed(1))
            : 0,
        nome,
        registros: entry.registros,
        reprovados: reprovadosPorProfessor.get(nome) ?? 0,
      }))
      .sort((a, b) => b.mediaPercentual - a.mediaPercentual)
  }, [dadosFiltrados])

  const stats = useMemo(() => {
    const totalProfessores = data.length
    const totalDisciplinas = data.reduce((acc, p) => acc + p.disciplinas, 0)
    const totalRegistros = data.reduce((acc, p) => acc + p.registros, 0)
    const reprovados = data.reduce((acc, p) => acc + p.reprovados, 0)
    return { reprovados, totalDisciplinas, totalProfessores, totalRegistros }
  }, [data])

  const columns: Column<ProfessorData>[] = [
    {
      accessorKey: 'nome',
      cell: (row) => <span className="font-medium">{row.nome}</span>,
      header: 'Professor',
      sortable: true,
      sortValue: (row) => row.nome,
      tooltip: 'Professor responsável pelas disciplinas',
    },
    {
      accessorKey: 'disciplinas',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.disciplinas)}</span>,
      exportType: 'number',
      header: 'Disciplinas',
      sortable: true,
      sortValue: (row) => row.disciplinas,
      tooltip: 'Disciplinas distintas ministradas pelo professor',
    },
    {
      accessorKey: 'registros',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.registros)}</span>,
      className: 'hidden sm:table-cell',
      exportType: 'number',
      header: 'Registros',
      sortable: true,
      sortValue: (row) => row.registros,
      tooltip: 'Quantidade total de registros de frequência do professor',
    },
    {
      accessorKey: 'reprovados',
      cell: (row) => <ReprovadosCell count={row.reprovados} />,
      className: 'hidden sm:table-cell',
      exportType: 'number',
      header: 'Reprovados',
      sortable: true,
      sortValue: (row) => row.reprovados,
      tooltip:
        'Registros do professor com mais de 25% de faltas acumuladas — reprovados por frequência (25% exato não reprova)',
    },
    {
      accessorKey: 'mediaPercentual',
      cell: (row) => (
        <span className="tabular-nums">{formatPercentValue(row.mediaPercentual, 1)}</span>
      ),
      className: 'hidden md:table-cell',
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Média % Período',
      sortable: true,
      sortValue: (row) => row.mediaPercentual,
      tooltip: 'Média do percentual de faltas no período das disciplinas do professor',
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
      tooltip:
        'Média do percentual de faltas acumulado (total) das disciplinas do professor — indicador agregado; a reprovação por frequência é avaliada por registro (25% exato não reprova)',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data,
    reportKey: 'frequencias-professores',
    title: 'Professores',
  })

  if (frequencias.length === 0) {
    return (
      <ImportEmptyState
        description="Nenhuma frequência encontrada para exibir o panorama por professor."
        icon={GraduationCap}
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
            description="Professores com registros"
            icon={GraduationCap}
            title="Total de Professores"
            tooltip="Professores com ao menos um registro de frequência vinculado"
            value={stats.totalProfessores}
            variant="blue"
          />
          <StatsCard
            description="Disciplinas ministradas no total"
            icon={BookOpen}
            title="Disciplinas"
            tooltip="Soma de disciplinas distintas ministradas por cada professor"
            value={stats.totalDisciplinas}
            variant="violet"
          />
          <StatsCard
            description="Registros de frequência no total"
            icon={Users}
            title="Total de Registros"
            tooltip="Quantidade total de registros distribuídos entre os professores"
            value={stats.totalRegistros}
            variant="emerald"
          />
          <StatsCard
            description="Disciplinas reprovadas por frequência no total"
            icon={AlertTriangle}
            title="Reprovados por Frequência"
            tooltip="Disciplinas (registros) reprovadas por frequência ministradas pelos professores — mais de 25% de faltas acumuladas (25% exato não reprova)"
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
              icon: AlertTriangle,
              label: 'Situação UC',
              onChange: setSituacaoFilter,
              options: [{ label: 'Todas as situações', value: 'all' }, ...situacaoOptions],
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
            fileName="frequencias-professores"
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
