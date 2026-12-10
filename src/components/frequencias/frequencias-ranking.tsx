'use client'

import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Gauge,
  GraduationCap,
  Percent,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react'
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
import { FALTAS_LIMIT_PERCENT, isReprovadoPorFalta } from '@/lib/frequencias'
import { formatPercent } from '@/lib/utils'

interface FrequenciasRankingProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  onRefresh: () => Promise<void>
  refreshing: boolean
  students: Student[]
}

interface RankingRow {
  faltas: number
  percentual: number
  position: number
  registro: Frequencia
}

export function FrequenciasRanking({
  cursos,
  frequencias,
  onRefresh,
  refreshing,
  students,
}: FrequenciasRankingProps) {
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

  const ranking = useMemo<RankingRow[]>(() => {
    return [...filteredFrequencias]
      .sort((a, b) => {
        // Critério principal: percentual de faltas acumulado (total) desc
        const pct = (b.percentualFaltasTotal ?? 0) - (a.percentualFaltasTotal ?? 0)
        if (pct !== 0) return pct
        // Desempate 1: maior número de faltas brutas
        const faltas = b.faltas - a.faltas
        if (faltas !== 0) return faltas
        // Desempate 2: nome do estudante (posição determinística)
        return a.estudante.nome.localeCompare(b.estudante.nome, 'pt-BR')
      })
      .map((registro, index) => ({
        faltas: registro.faltas,
        percentual: registro.percentualFaltasTotal ?? 0,
        position: index + 1,
        registro,
      }))
  }, [filteredFrequencias])

  // Stats calculados sobre o ranking filtrado — sempre consistentes com a tabela
  const stats = useMemo(() => {
    const acimaLimite = ranking.filter((r) => isReprovadoPorFalta(r.percentual)).length
    const acima10 = ranking.filter(
      (r) => r.percentual >= 10 && r.percentual <= FALTAS_LIMIT_PERCENT,
    ).length
    const abaixo10 = ranking.filter((r) => r.percentual < 10).length
    return { abaixo10, acima10, acimaLimite, total: ranking.length }
  }, [ranking])

  const columns: Column<RankingRow>[] = [
    {
      accessorKey: 'position',
      cell: (row) => (
        <span
          className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-bold ${
            row.position <= 3
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
              : 'bg-muted text-muted-foreground'
          }`}
        >
          {row.position}
        </span>
      ),
      exportAccessor: (row) => row.position,
      exportType: 'number',
      header: '#',
      tooltip: 'Posição no ranking de faltas',
    },
    {
      accessorKey: 'registro.estudante.nome',
      cell: (row) => <span className="text-xs font-medium">{row.registro.estudante.nome}</span>,
      exportAccessor: (row) => row.registro.estudante.nome,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.registro.estudante.nome,
      tooltip: 'Nome do estudante',
    },
    {
      accessorKey: 'registro.estudante.codigoMatricula',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.registro.estudante.codigoMatricula}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.registro.estudante.codigoMatricula,
      header: 'Matrícula',
      sortable: true,
      sortValue: (row) => row.registro.estudante.codigoMatricula,
      tooltip: 'Código da matrícula do estudante',
    },
    {
      accessorKey: 'registro.unidadeCurricular',
      cell: (row) => (
        <span className="text-muted-foreground max-w-40 truncate text-xs">
          {row.registro.unidadeCurricular}
        </span>
      ),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.registro.unidadeCurricular,
      header: 'Disciplina',
      sortable: true,
      sortValue: (row) => row.registro.unidadeCurricular,
      tooltip: 'Unidade curricular cursada pelo estudante',
    },
    {
      accessorKey: 'registro.classe',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.registro.classe ?? '—'}
        </span>
      ),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.registro.classe,
      header: 'Classe',
      tooltip: 'Classe da disciplina',
    },
    {
      accessorKey: 'registro.professor',
      cell: (row) => (
        <span className="text-muted-foreground max-w-36 truncate text-xs">
          {row.registro.professor}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.registro.professor,
      header: 'Professor',
      tooltip: 'Professor responsável pela disciplina',
    },
    {
      accessorKey: 'faltas',
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums">
          {row.faltas} / {row.registro.quantidadeAulas ?? '—'}
        </span>
      ),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => `${row.faltas} / ${row.registro.quantidadeAulas ?? '—'}`,
      header: 'Faltas/Aulas',
      sortable: true,
      sortValue: (row) => row.faltas,
      tooltip: 'Total de faltas em relação às aulas do período',
    },
    {
      accessorKey: 'percentual',
      cell: (row) => <FaltasBadge percent={row.percentual} />,
      exportAccessor: (row) => row.percentual,
      exportFormat: 'percentage',
      exportType: 'number',
      header: '% Total',
      sortable: true,
      sortValue: (row) => row.percentual,
      tooltip: `Percentual de faltas acumulado no total — acima de ${FALTAS_LIMIT_PERCENT}% indica reprovação por frequência (25% exato não reprova)`,
    },
    {
      accessorKey: 'registro.situacaoUC',
      cell: (row) => <UcSituationBadge situacao={row.registro.situacaoUC} />,
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => row.registro.situacaoUC,
      header: 'Situação UC',
      tooltip: 'Situação atual da unidade curricular',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <ViewStudentButton
          matriculaId={row.registro.matriculaId}
          studentId={row.registro.estudante.id}
        />
      ),
      className: 'w-15',
      header: 'Ação',
      headerClassName: 'w-15',
      tooltip: 'Visualizar perfil completo do estudante',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: ranking,
    reportKey: 'frequencias-ranking',
    title: 'Ranking de Faltas',
  })

  if (frequencias.length === 0) {
    return (
      <ImportEmptyState
        description="Importe um relatório de frequências para visualizar o ranking de faltas."
        icon={Trophy}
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
            description={`${formatPercent(stats.acimaLimite, stats.total)} dos registros`}
            icon={ShieldAlert}
            title={`Acima de ${FALTAS_LIMIT_PERCENT}%`}
            tooltip={`Registros com mais de ${FALTAS_LIMIT_PERCENT}% de faltas acumuladas — reprovação por frequência (25% exato não reprova)`}
            value={stats.acimaLimite}
            variant="red"
          />
          <StatsCard
            description={`Entre 10% e ${FALTAS_LIMIT_PERCENT}%`}
            icon={AlertTriangle}
            title="Atenção"
            tooltip="Registros entre 10% e 25% de faltas acumuladas — ainda não reprovados, mas merecem acompanhamento"
            value={stats.acima10}
            variant="amber"
          />
          <StatsCard
            description="Abaixo de 10%"
            icon={CheckCircle2}
            title="Dentro do Normal"
            tooltip="Registros com menos de 10% de faltas acumuladas"
            value={stats.abaixo10}
            variant="emerald"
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

      <FadeIn delay={150}>
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
          <Gauge className="size-4 shrink-0" />
          <p>
            Ranking ordenado pelo <strong>percentual de faltas acumulado (total)</strong>. Acima de{' '}
            <strong>{FALTAS_LIMIT_PERCENT}%</strong> o estudante está{' '}
            <strong>reprovado por frequência</strong> — não é apenas um alerta de risco: a
            reprovação já está configurada.
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={180}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="frequencias-ranking"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn delay={200}>
        <DataTable
          columns={columns}
          data={ranking}
          emptyMessage="Nenhum resultado para os filtros aplicados."
          keyExtractor={(row) => row.registro.id}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}
