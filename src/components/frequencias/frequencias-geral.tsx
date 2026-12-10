'use client'

import { AlertTriangle, BookOpen, GraduationCap, ListChecks, Percent, Users } from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { FaltasBadge } from '@/components/frequencias/faltas-badge'
import { UcSituationBadge } from '@/components/frequencias/situacao-uc-badge'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { ViewStudentButton } from '@/components/ui/view-student-button'
import { useExport } from '@/hooks/use-export'
import { useFrequenciasFiltros } from '@/hooks/use-frequencias-filtros'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { countReprovadoPorFalta, FALTAS_LIMIT_PERCENT } from '@/lib/frequencias'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface FrequenciasGeralProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  onRefresh: () => Promise<void>
  refreshing: boolean
  students: Student[]
}

export function FrequenciasGeral({
  cursos,
  frequencias,
  onRefresh,
  refreshing,
  students,
}: FrequenciasGeralProps) {
  // Filtros compartilhados com TODAS as abas (curso, período, disciplina,
  // classe, professor, situação e nome) + cascata com a última escolha vencendo.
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

  const filteredData = filteredFrequencias

  // Stats acompanham os filtros (mesmo padrão das outras páginas: calculados sobre filteredData)
  const stats = useMemo(() => {
    const total = filteredData.length
    const alunos = new Set(filteredData.map((f) => f.estudanteId)).size
    const disciplinas = new Set(filteredData.map((f) => f.unidadeCurricular)).size
    const acimaLimite = countReprovadoPorFalta(filteredData)

    const somaFaltas = filteredData.reduce((acc, f) => acc + f.faltas, 0)
    const mediaFaltas = total > 0 ? somaFaltas / total : null

    const somaPercentual = filteredData.reduce((acc, f) => acc + (f.percentualFaltasTotal ?? 0), 0)
    const mediaPercentual = total > 0 ? formatPercentValue(somaPercentual / total, 1) : null

    return { acimaLimite, alunos, disciplinas, mediaFaltas, mediaPercentual, total }
  }, [filteredData])

  const columns: Column<Frequencia>[] = [
    {
      accessorKey: 'estudante.nome',
      cell: (row) => <span className="text-xs font-medium">{row.estudante.nome}</span>,
      exportAccessor: (row) => row.estudante.nome,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.estudante.nome,
      tooltip: 'Nome do estudante',
    },
    {
      accessorKey: 'estudante.codigoMatricula',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.estudante.codigoMatricula}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.estudante.codigoMatricula,
      header: 'Matrícula',
      sortable: true,
      sortValue: (row) => row.estudante.codigoMatricula,
      tooltip: 'Código da matrícula do estudante',
    },
    {
      accessorKey: 'unidadeCurricular',
      cell: (row) => (
        <span className="text-muted-foreground max-w-40 truncate text-xs">
          {row.unidadeCurricular}
        </span>
      ),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.unidadeCurricular,
      header: 'Disciplina',
      sortable: true,
      sortValue: (row) => row.unidadeCurricular,
      tooltip: 'Unidade curricular cursada pelo estudante',
    },
    {
      accessorKey: 'classe',
      cell: (row) => <span className="font-mono text-xs font-medium">{row.classe ?? '—'}</span>,
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.classe,
      header: 'Classe',
      sortable: true,
      sortValue: (row) => row.classe ?? '',
      tooltip: 'Classe da disciplina',
    },
    {
      accessorKey: 'professor',
      cell: (row) => (
        <span className="text-muted-foreground max-w-36 truncate text-xs">{row.professor}</span>
      ),
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => row.professor,
      header: 'Professor',
      sortable: true,
      sortValue: (row) => row.professor,
      tooltip: 'Professor responsável pela disciplina',
    },
    {
      accessorKey: 'quantidadeAulas',
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">
          {row.quantidadeAulas != null ? formatNumber(row.quantidadeAulas) : '—'}
        </span>
      ),
      className: 'hidden lg:table-cell',
      exportType: 'number',
      header: 'Aulas',
      sortable: true,
      sortValue: (row) => row.quantidadeAulas ?? 0,
      tooltip: 'Quantidade total de aulas da disciplina',
    },
    {
      accessorKey: 'faltas',
      cell: (row) => (
        <span className="font-mono text-xs font-medium tabular-nums">{row.faltas}</span>
      ),
      exportType: 'number',
      header: 'Faltas',
      sortable: true,
      sortValue: (row) => row.faltas,
      tooltip: 'Total de faltas do estudante na disciplina',
    },
    {
      accessorKey: 'percentualFaltasNoPeriodo',
      cell: (row) => <FaltasPercentCell percent={row.percentualFaltasNoPeriodo} />,
      exportFormat: 'percentage',
      exportType: 'number',
      header: '% Período',
      sortable: true,
      sortValue: (row) => row.percentualFaltasNoPeriodo ?? 0,
      tooltip:
        'Percentual de faltas no período (a reprovação por frequência é avaliada pelo percentual total)',
    },
    {
      accessorKey: 'percentualFaltasTotal',
      cell: (row) => <FaltasBadge percent={row.percentualFaltasTotal} />,
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.percentualFaltasTotal,
      exportFormat: 'percentage',
      exportType: 'number',
      header: '% Total',
      sortable: true,
      sortValue: (row) => row.percentualFaltasTotal ?? 0,
      tooltip: `Percentual de faltas acumulado — acima de ${FALTAS_LIMIT_PERCENT}% indica reprovação por frequência (25% exato não reprova)`,
    },
    {
      accessorKey: 'situacaoUC',
      cell: (row) => <UcSituationBadge situacao={row.situacaoUC} />,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.situacaoUC,
      header: 'Situação UC',
      sortable: true,
      sortValue: (row) => row.situacaoUC,
      tooltip: 'Situação atual da unidade curricular',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <ViewStudentButton matriculaId={row.matriculaId} studentId={row.estudante.id} />
      ),
      className: 'w-15',
      header: 'Ação',
      headerClassName: 'w-15',
      tooltip: 'Visualizar perfil completo do estudante',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredData,
    reportKey: 'frequencias',
    title: 'Frequências',
  })

  if (frequencias.length === 0) {
    return (
      <ImportEmptyState
        description="Importe um relatório de frequências para começar."
        icon={ListChecks}
        tab="frequencias"
        title="Nenhuma frequência encontrada"
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
            description={`${formatNumber(stats.disciplinas)} disciplina${stats.disciplinas !== 1 ? 's' : ''}`}
            icon={BookOpen}
            title="Disciplinas"
            tooltip="Unidades curriculares distintas com frequência registrada"
            value={stats.disciplinas}
            variant="emerald"
          />
          <StatsCard
            description={
              stats.mediaFaltas != null
                ? `Média de ${stats.mediaFaltas.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} faltas por registro`
                : '—'
            }
            icon={Percent}
            title="Média de Faltas"
            tooltip="Média de faltas por registro e percentual médio de faltas acumulado (total)"
            value={stats.mediaPercentual ?? '—'}
            variant="amber"
          />
          <StatsCard
            description={`Disciplina${stats.acimaLimite !== 1 ? 's' : ''} acima de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas`}
            icon={AlertTriangle}
            title="Reprovados por Frequência"
            tooltip={`Disciplinas (registros) com mais de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas — reprovação por frequência (25% exato não reprova)`}
            value={stats.acimaLimite}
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

      {/* Export */}
      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="frequencias"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      {/* Table */}
      <FadeIn delay={170}>
        <DataTable
          columns={columns}
          data={filteredData}
          emptyMessage="Nenhum resultado para os filtros aplicados."
          keyExtractor={(row) => row.id}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}

function FaltasPercentCell({ percent }: { percent: null | number }) {
  // Célula apenas informativa — a regra de reprovação (> 25%) é avaliada pelo percentual total
  if (percent === null) {
    return <span className="text-muted-foreground text-xs tabular-nums">—</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums">
      <div className="bg-muted h-1.5 w-full max-w-12 overflow-hidden rounded-full">
        <div
          className="bg-muted-foreground/40 h-full rounded-full"
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
      {formatPercentValue(percent, 1)}
    </span>
  )
}
