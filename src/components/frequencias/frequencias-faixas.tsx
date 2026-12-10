'use client'

import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  GraduationCap,
  ListChecks,
  Percent,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import type { Column } from '@/components/ui/data-table'
import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useExport } from '@/hooks/use-export'
import { useFrequenciasFiltros } from '@/hooks/use-frequencias-filtros'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import {
  countReprovadoPorFalta,
  FAIXAS_FALTAS,
  type FaixaSituacao,
  FALTAS_LIMIT_PERCENT,
  percentualEmFaixaFaltas,
} from '@/lib/frequencias'
import { cn, formatNumber, formatPercentValue } from '@/lib/utils'

interface FaixaData {
  alunos: number
  color: string
  faixa: string
  min: number
  nivel: string
  percentual: number
  registros: number
  situacao: FaixaSituacao
}

interface FrequenciasFaixasProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  onRefresh: () => Promise<void>
  refreshing: boolean
  students: Student[]
}

const SITUACAO_CONFIG: Record<FaixaSituacao, { label: string; style: string }> = {
  atencao: {
    label: 'Atenção',
    style: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  },
  normal: {
    label: 'Normal',
    style: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  },
  reprovado: {
    label: 'Reprovado por Frequência',
    style: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  },
}

export function FrequenciasFaixas({
  cursos,
  frequencias,
  onRefresh,
  refreshing,
  students,
}: FrequenciasFaixasProps) {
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
    faixa,
    faixaOptions,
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
    setFaixa,
    setNome,
    setPeriodo,
    setProfessor,
    setSituacao,
    situacao,
    situacaoOptions,
  } = useFrequenciasFiltros({ cursos, frequencias, students })

  const faixas = useMemo<FaixaData[]>(() => {
    const total = filteredFrequencias.length
    return FAIXAS_FALTAS.map((faixa) => {
      const registros = filteredFrequencias.filter((f) =>
        percentualEmFaixaFaltas(f.percentualFaltasTotal ?? 0, faixa),
      )
      const alunos = new Set(registros.map((f) => f.estudanteId)).size
      return {
        alunos,
        color: faixa.color,
        faixa: faixa.label,
        min: faixa.min,
        nivel: faixa.nivel,
        percentual: total > 0 ? (registros.length / total) * 100 : 0,
        registros: registros.length,
        situacao: faixa.situacao,
      }
    })
  }, [filteredFrequencias])

  const stats = useMemo(() => {
    const total = filteredFrequencias.length
    const alunos = new Set(filteredFrequencias.map((f) => f.estudanteId)).size
    const reprovados = countReprovadoPorFalta(filteredFrequencias)
    const faixaPrincipal = faixas.reduce((acc, f) => (f.registros > acc.registros ? f : acc))
    return { alunos, faixaPrincipal, reprovados, total }
  }, [faixas, filteredFrequencias])

  const columns: Column<FaixaData>[] = [
    {
      accessorKey: 'faixa',
      cell: (row) => <span className="font-medium">{row.faixa}</span>,
      header: 'Faixa de Frequência',
      sortable: true,
      sortValue: (row) => row.min,
      tooltip: 'Faixa do percentual de faltas acumulado (total)',
    },
    {
      accessorKey: 'registros',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.registros)}</span>,
      exportType: 'number',
      header: 'Registros',
      sortable: true,
      sortValue: (row) => row.registros,
      tooltip: 'Registros de frequência dentro da faixa',
    },
    {
      accessorKey: 'alunos',
      cell: (row) => <span className="tabular-nums">{formatNumber(row.alunos)}</span>,
      className: 'hidden sm:table-cell',
      exportType: 'number',
      header: 'Alunos',
      sortable: true,
      sortValue: (row) => row.alunos,
      tooltip: 'Estudantes únicos com ao menos um registro na faixa',
    },
    {
      accessorKey: 'percentual',
      cell: (row) => <span className="tabular-nums">{formatPercentValue(row.percentual, 1)}</span>,
      exportAccessor: (row) => row.percentual,
      exportFormat: 'percentage',
      exportType: 'number',
      header: '% dos Registros',
      sortable: true,
      sortValue: (row) => row.percentual,
      tooltip: 'Proporção dos registros totais dentro da faixa',
    },
    {
      accessorKey: 'situacao',
      cell: (row) => <FaixaSituacaoBadge situacao={row.situacao} />,
      className: 'hidden md:table-cell',
      exportAccessor: (row) => SITUACAO_CONFIG[row.situacao].label,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.situacao,
      tooltip: `Situação da faixa de faltas — percentuais acima de ${FALTAS_LIMIT_PERCENT}% indicam reprovação por frequência (25% exato não reprova)`,
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: faixas,
    reportKey: 'frequencias-faixas',
    title: 'Faixas de Frequência',
  })

  if (frequencias.length === 0) {
    return (
      <ImportEmptyState
        description="Importe um relatório de frequências para visualizar a distribuição por faixas."
        icon={BarChart3}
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
            description={`${formatNumber(stats.total)} registro${stats.total !== 1 ? 's' : ''}`}
            icon={ListChecks}
            title="Total de Registros"
            tooltip="Quantidade total de registros de frequência"
            value={stats.total}
            variant="blue"
          />
          <StatsCard
            description={`${formatNumber(stats.alunos)} estudante${stats.alunos !== 1 ? 's' : ''}`}
            icon={Users}
            title="Alunos"
            tooltip="Estudantes com pelo menos um registro de frequência"
            value={stats.alunos}
            variant="violet"
          />
          <StatsCard
            description="Faixa com mais registros"
            icon={BarChart3}
            title="Faixa Principal"
            tooltip="Faixa do percentual de faltas acumulado com o maior número de registros"
            value={stats.total > 0 ? stats.faixaPrincipal.nivel : '—'}
            variant="amber"
          />
          <StatsCard
            description={`Disciplina${stats.reprovados !== 1 ? 's' : ''} acima de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas`}
            icon={AlertTriangle}
            title="Reprovados por Frequência"
            tooltip={`Disciplinas (registros) com mais de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas — reprovação por frequência (25% exato não reprova)`}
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
            {
              allLabel: 'Todas as faixas',
              icon: Percent,
              label: 'Faixa de Faltas',
              onChange: setFaixa,
              options: faixaOptions,
              placeholder: 'Faixa de faltas',
              value: faixa,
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

      {/* Distribuição por faixa */}
      <FadeIn delay={150}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <BarChart3 className="size-4" />
              Distribuição por Faixa de Frequência
            </CardTitle>
            <CardDescription className="text-xs">
              Registros distribuídos pelo percentual de faltas acumulado (total)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mounted ? (
              <div className="flex h-62.5 items-center justify-center">
                <div className="bg-muted h-40 w-40 animate-pulse rounded-full" />
              </div>
            ) : (
              <>
                <div className="h-62.5 w-full">
                  <ResponsiveContainer height={250} width="100%">
                    <PieChart>
                      <Pie
                        cx="50%"
                        cy="50%"
                        data={faixas}
                        dataKey="registros"
                        innerRadius={60}
                        nameKey="faixa"
                        outerRadius={95}
                        paddingAngle={2}
                        strokeWidth={0}
                      >
                        {faixas.map((entry, index) => (
                          <Cell fill={entry.color} key={`cell-${index}`} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null
                          const dataItem = payload[0].payload as FaixaData
                          return (
                            <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                              <p className="font-medium">{dataItem.faixa}</p>
                              <p className="text-muted-foreground">
                                {formatNumber(dataItem.registros)} registro
                                {dataItem.registros !== 1 ? 's' : ''} —{' '}
                                {formatPercentValue(dataItem.percentual, 1)}
                              </p>
                            </div>
                          )
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  {faixas.map((item) => (
                    <div className="flex items-center gap-1.5" key={item.faixa}>
                      <div
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-muted-foreground text-xs">
                        {item.faixa} · {formatNumber(item.registros)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </FadeIn>

      <FadeIn delay={200}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="frequencias-faixas"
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
          data={faixas}
          emptyMessage="Nenhum resultado para os filtros aplicados."
          keyExtractor={(row) => row.faixa}
          pageSize={6}
        />
      </FadeIn>
    </div>
  )
}

function FaixaSituacaoBadge({ situacao }: { situacao: FaixaSituacao }) {
  const config = SITUACAO_CONFIG[situacao]
  return (
    <Badge className={cn('font-medium whitespace-nowrap', config.style)} variant="secondary">
      {config.label}
    </Badge>
  )
}
