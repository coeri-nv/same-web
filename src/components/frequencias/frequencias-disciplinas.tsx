'use client'

import { AlertTriangle, BookOpen, GraduationCap, ListChecks, Users } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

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
import { useFrequenciasFiltros } from '@/hooks/use-frequencias-filtros'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { countReprovadoPorFalta, countReprovadoPorFaltaPorChave } from '@/lib/frequencias'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface DisciplinaData {
  faltas: number
  mediaPercentual: number
  mediaPercentualTotal: number
  name: string
  professores: string
  registros: number
  reprovados: number
}

interface FrequenciasDisciplinasProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  onRefresh: () => Promise<void>
  refreshing: boolean
  students: Student[]
}

export function FrequenciasDisciplinas({
  cursos,
  frequencias,
  onRefresh,
  refreshing,
  students,
}: FrequenciasDisciplinasProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  // Filtros compartilhados com TODAS as abas + cascata com a última escolha vencendo.
  const {
    classe,
    classeOptions,
    curso,
    cursoOptions,
    disciplina,
    disciplinaOptions,
    filteredFrequencias,
    hasActiveFilters,
    limpar,
    nome,
    periodo,
    periodoOptions,
    professor,
    professorOptions,
    setClasse,
    setCurso,
    setDisciplina,
    setNome,
    setPeriodo,
    setProfessor,
    setSituacao,
    situacao,
    situacaoOptions,
  } = useFrequenciasFiltros({ cursos, frequencias, students })

  const data = useMemo<DisciplinaData[]>(() => {
    const map = new Map<
      string,
      {
        faltas: number
        professores: Set<string>
        registros: number
        somaPercentual: number
        somaPercentualTotal: number
      }
    >()

    for (const f of filteredFrequencias) {
      const entry = map.get(f.unidadeCurricular) ?? {
        faltas: 0,
        professores: new Set<string>(),
        registros: 0,
        somaPercentual: 0,
        somaPercentualTotal: 0,
      }
      entry.faltas += f.faltas
      entry.professores.add(f.professor)
      entry.registros += 1
      entry.somaPercentual += f.percentualFaltasNoPeriodo ?? 0
      entry.somaPercentualTotal += f.percentualFaltasTotal ?? 0
      map.set(f.unidadeCurricular, entry)
    }

    const reprovadosPorDisciplina = countReprovadoPorFaltaPorChave(
      filteredFrequencias,
      (f) => f.unidadeCurricular,
    )

    return [...map.entries()]
      .map(([name, entry]) => ({
        faltas: entry.faltas,
        mediaPercentual:
          entry.registros > 0 ? Number((entry.somaPercentual / entry.registros).toFixed(1)) : 0,
        mediaPercentualTotal:
          entry.registros > 0
            ? Number((entry.somaPercentualTotal / entry.registros).toFixed(1))
            : 0,
        name,
        professores: [...entry.professores].sort((a, b) => a.localeCompare(b, 'pt-BR')).join(', '),
        registros: entry.registros,
        reprovados: reprovadosPorDisciplina.get(name) ?? 0,
      }))
      .sort((a, b) => b.mediaPercentual - a.mediaPercentual)
  }, [filteredFrequencias])

  const stats = useMemo(() => {
    return {
      disciplinas: data.length,
      registros: data.reduce((acc, d) => acc + d.registros, 0),
      reprovados: countReprovadoPorFalta(filteredFrequencias),
    }
  }, [data, filteredFrequencias])

  const columns: Column<DisciplinaData>[] = [
    {
      accessorKey: 'name',
      cell: (row) => <span className="font-medium">{row.name}</span>,
      header: 'Disciplina',
      sortable: true,
      sortValue: (row) => row.name,
      tooltip: 'Unidade curricular cursada',
    },
    {
      accessorKey: 'registros',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.registros)}</span>,
      exportType: 'number',
      header: 'Registros',
      sortable: true,
      sortValue: (row) => row.registros,
      tooltip: 'Quantidade de registros de frequência da disciplina',
    },
    {
      accessorKey: 'faltas',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.faltas)}</span>,
      className: 'hidden sm:table-cell',
      exportType: 'number',
      header: 'Faltas (total)',
      sortable: true,
      sortValue: (row) => row.faltas,
      tooltip: 'Total de faltas somadas de todos os registros da disciplina',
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
        'Registros desta disciplina com mais de 25% de faltas acumuladas — reprovados por frequência (25% exato não reprova)',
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
      tooltip: 'Média do percentual de faltas no período da disciplina',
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
        'Média do percentual de faltas acumulado (total) dos registros da disciplina — indicador agregado; a reprovação por frequência é avaliada por registro (25% exato não reprova)',
    },
    {
      accessorKey: 'professores',
      cell: (row) => (
        <span className="text-muted-foreground max-w-60 truncate">{row.professores}</span>
      ),
      className: 'hidden md:table-cell',
      header: 'Professores',
      sortable: true,
      sortValue: (row) => row.professores,
      tooltip: 'Professores que ministram a disciplina',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data,
    reportKey: 'frequencias-disciplinas',
    title: 'Disciplinas',
  })

  const { theme } = useTheme()
  const isDarkMode = theme === 'dark'

  const hasData = data.length > 0

  // Altura dinâmica: cada disciplina ganha espaço próprio no eixo vertical,
  // evitando que as barras fiquem espremidas quando há muitas disciplinas.
  const MIN_CHART_HEIGHT = 250
  const MAX_CHART_HEIGHT = 720
  const ROW_HEIGHT = 42
  const chartHeight = hasData
    ? Math.min(MAX_CHART_HEIGHT, Math.max(MIN_CHART_HEIGHT, data.length * ROW_HEIGHT))
    : MIN_CHART_HEIGHT

  if (!mounted) {
    return (
      <div aria-hidden className="w-full" style={{ height: chartHeight }}>
        <div className="flex h-full items-center justify-center">
          <div className="bg-muted h-full min-h-48 w-full animate-pulse rounded-md" />
        </div>
      </div>
    )
  }

  if (frequencias.length === 0) {
    return (
      <ImportEmptyState
        description="Nenhuma frequência encontrada para exibir o panorama por disciplina."
        icon={BookOpen}
        tab="frequencias"
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="space-y-6">
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatsCard
            description="Disciplinas com frequência registrada"
            icon={BookOpen}
            title="Total de Disciplinas"
            tooltip="Quantidade de unidades curriculares com registros de frequência"
            value={stats.disciplinas}
            variant="blue"
          />
          <StatsCard
            description="Registros de frequência no total"
            icon={ListChecks}
            title="Total de Registros"
            tooltip="Quantidade total de registros distribuídos entre as disciplinas"
            value={stats.registros}
            variant="violet"
          />
          <StatsCard
            description="Disciplinas reprovadas por frequência no total"
            icon={AlertTriangle}
            title="Reprovados por Frequência"
            tooltip="Disciplinas (registros) reprovados por frequência — percentual de faltas total acima de 25% (25% exato não reprova)"
            value={stats.reprovados}
            variant="red"
          />
        </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{ onChange: setCurso, options: cursoOptions, value: curso }}
          customFilters={[
            {
              allLabel: 'Todas as disciplinas',
              icon: BookOpen,
              label: 'Disciplina',
              onChange: setDisciplina,
              options: disciplinaOptions,
              placeholder: 'Disciplina',
              value: disciplina,
            },
            {
              allLabel: 'Todas as classes',
              icon: GraduationCap,
              label: 'Classe',
              onChange: setClasse,
              options: classeOptions,
              placeholder: 'Classe',
              value: classe,
            },
            {
              allLabel: 'Todos os professores',
              icon: Users,
              label: 'Professor',
              onChange: setProfessor,
              options: professorOptions,
              placeholder: 'Professor',
              value: professor,
            },
            {
              allLabel: 'Todas as situações',
              icon: AlertTriangle,
              label: 'Situação UC',
              onChange: setSituacao,
              options: situacaoOptions,
              placeholder: 'Situação',
              value: situacao,
            },
          ]}
          hasActiveFilters={hasActiveFilters}
          nameFilter={{ onChange: setNome, value: nome }}
          onClear={limpar}
          periodFilter={{
            onChange: setPeriodo,
            options: periodoOptions,
            value: periodo,
          }}
        />
      </FadeIn>

      {hasData && (
        <FadeIn delay={150}>
          <div className="rounded-lg border p-4">
            <h3 className="mb-4 text-sm font-medium">Média de Faltas no Período por Disciplina</h3>
            <div className="w-full" style={{ height: chartHeight }}>
              <ResponsiveContainer height={chartHeight} width="100%">
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ bottom: 0, left: 0, right: 20, top: 0 }}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    axisLine={false}
                    stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    type="number"
                  />
                  <YAxis
                    axisLine={false}
                    dataKey="name"
                    stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    type="category"
                    width={130}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null
                      const item = payload[0]
                      const dataItem = item.payload as DisciplinaData
                      return (
                        <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                          <p className="font-medium">{dataItem.name}</p>
                          <p className="text-muted-foreground">
                            Média de {formatPercentValue(Number(item.value), 1)} de faltas no
                            período ({dataItem.registros} registro
                            {dataItem.registros !== 1 ? 's' : ''})
                          </p>
                        </div>
                      )
                    }}
                  />
                  <Bar
                    dataKey="mediaPercentual"
                    fill="var(--chart-2)"
                    maxBarSize={28}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </FadeIn>
      )}

      <FadeIn delay={200}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="frequencias-disciplinas"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={data}
          emptyMessage="Nenhum resultado para os filtros aplicados."
          keyExtractor={(row) => row.name}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}
