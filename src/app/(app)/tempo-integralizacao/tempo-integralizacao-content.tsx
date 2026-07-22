'use client'

import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Clock,
  Eye,
  Gauge,
  Signal,
  UserCheck,
} from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type {
  ApiCursoDTO as Curso,
  ApiEstudanteDTO as Student,
  ApiMatriculaDTO as StudentEnrollment,
} from '@/types/api'

import { SituationBadge } from '@/components/estudantes/situation-badge'
import { ObservationCard } from '@/components/observation-card'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { getLevelFromPercent, LevelBadge } from '@/components/ui/level-badge'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cn, flattenStudentVinculos } from '@/lib/utils'

interface TempoIntegralizacaoContentProps {
  fetchError?: boolean
  students: Student[]
}

interface TimeMonitorInfo {
  course: Curso
  elapsedPercent: number
  ingressDate: Date
  limitEndDate: Date
  periodoEntrada: string
  remainingDays: number
  student: Student
  totalDays: number
  vinculo: StudentEnrollment
}

const PAGE_SIZE = 10

export function TempoIntegralizacaoContent({
  fetchError,
  students: initialStudents,
}: TempoIntegralizacaoContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
    students,
  } = useApiStudents({ initialError: fetchError, initialStudents })

  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))
  const [levelFilter, setLevelFilter] = useQueryState('nivel', parseAsString.withDefault('all'))
  const [situacaoFilter, setSituacaoFilter] = useQueryState(
    'situacao',
    parseAsString.withDefault('all'),
  )

  // Derive filter options dynamically from matrícula data
  const filterOptions = useMemo(() => {
    const courseSet = new Set<string>()
    const periodSet = new Set<string>()
    const situacaoSet = new Set<string>()

    for (const row of flattenStudentVinculos(students)) {
      courseSet.add(row.vinculo.curso.nome)
      periodSet.add(row.vinculo.periodoEntrada)
      situacaoSet.add(row.vinculo.situacao)
    }

    const courseOptions = [
      { label: 'Todos os cursos', value: 'all' },
      ...[...courseSet]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((c) => ({ label: c, value: c })),
    ]
    const periodOptions = [...periodSet]
      .sort((a, b) => b.localeCompare(a))
      .map((p) => ({ label: p, value: p }))
    const situacaoOptions = [...situacaoSet]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((s) => ({ label: s, value: s }))

    return { courseOptions, periodOptions, situacaoOptions }
  }, [students])

  const monitorData = useMemo(() => {
    const allRows = flattenStudentVinculos(students)
    const now = new Date()
    const result: TimeMonitorInfo[] = []

    for (const row of allRows) {
      const course = row.vinculo.curso

      const ingressDate = new Date(row.vinculo.dataIngresso)

      const limitEndDate = new Date(ingressDate)
      limitEndDate.setMonth(limitEndDate.getMonth() + course.prazoLimiteIntegralizacaoSemestres * 6)

      const totalDays = Math.round(
        (limitEndDate.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24),
      )
      const elapsedDays = Math.max(
        0,
        Math.min(
          totalDays,
          Math.round((now.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24)),
        ),
      )
      const elapsedPercent = totalDays > 0 ? (elapsedDays / totalDays) * 100 : 0
      const remainingDays = Math.max(0, totalDays - elapsedDays)

      result.push({
        course,
        elapsedPercent,
        ingressDate,
        limitEndDate,
        periodoEntrada: row.vinculo.periodoEntrada,
        remainingDays,
        student: row.student,
        totalDays,
        vinculo: row.vinculo,
      })
    }

    result.sort((a, b) => b.elapsedPercent - a.elapsedPercent)

    return result
  }, [students])

  const filteredData = useMemo(() => {
    return monitorData.filter((info) => {
      if (search && !info.student.nome.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (courseFilter !== 'all' && info.vinculo.curso.nome !== courseFilter) return false
      if (periodFilter !== 'all' && info.periodoEntrada !== periodFilter) return false
      if (levelFilter !== 'all' && getLevelFromPercent(info.elapsedPercent) !== levelFilter)
        return false
      if (situacaoFilter !== 'all' && info.vinculo.situacao !== situacaoFilter) return false
      return true
    })
  }, [monitorData, search, courseFilter, periodFilter, levelFilter, situacaoFilter])

  const stats = useMemo(() => {
    const data = filteredData
    const critico = data.filter((s) => getLevelFromPercent(s.elapsedPercent) === 'critico').length
    const atencao = data.filter((s) => getLevelFromPercent(s.elapsedPercent) === 'atencao').length
    const normal = data.filter((s) => getLevelFromPercent(s.elapsedPercent) === 'normal').length
    return { atencao, critico, normal }
  }, [filteredData])

  const columns: Column<TimeMonitorInfo>[] = [
    {
      accessorKey: 'student.nome',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.student.nome}</p>
          <p className="text-muted-foreground text-[10px]">{row.vinculo.codigoMatricula}</p>
        </div>
      ),
      exportAccessor: (row) => `${row.student.nome} (${row.vinculo.codigoMatricula})`,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome,
      tooltip: 'Nome do estudante e código da matrícula',
    },
    {
      accessorKey: 'vinculo.curso.nome',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">{row.vinculo.curso.nome}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-45 truncate',
      exportAccessor: (row) => row.vinculo.curso.nome,
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.vinculo.curso.nome,
      tooltip: 'Curso ao qual o estudante está vinculado',
    },
    {
      accessorKey: 'vinculo.situacao',
      cell: (row) => <SituationBadge situacao={row.vinculo.situacao} />,
      exportAccessor: (row) => row.vinculo.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.vinculo.situacao,
      tooltip: 'Situação atual da matrícula (Em curso, Trancado, Integralizado, etc.)',
    },
    {
      accessorKey: 'nivel',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        return <LevelBadge level={level} size="sm" />
      },
      exportAccessor: (row) => getLevelFromPercent(row.elapsedPercent),
      header: 'Nível',
      tooltip: 'Nível de risco baseado no percentual de tempo já decorrido',
    },
    {
      accessorKey: 'ingressDate',
      cell: (row) => formatDate(row.ingressDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.ingressDate),
      header: 'Ingresso',
      tooltip: 'Data de ingresso do estudante no curso',
    },
    {
      accessorKey: 'limitEndDate',
      cell: (row) => formatDate(row.limitEndDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.limitEndDate),
      header: 'Limite Máx.',
      tooltip: 'Data limite máxima para integralização do curso',
    },
    {
      accessorKey: 'remainingDays',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        const isPastLimit = row.remainingDays === 0
        return (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-xs font-medium',
              level === 'critico' && 'text-red-600 dark:text-red-400',
              level === 'atencao' && 'text-amber-600 dark:text-amber-400',
              level === 'normal' && 'text-emerald-600 dark:text-emerald-400',
            )}
          >
            <CalendarClock className="size-3" />
            {isPastLimit ? 'Limite excedido' : formatDays(row.remainingDays)}
          </span>
        )
      },
      exportAccessor: (row) => {
        if (row.remainingDays === 0) return 'Limite excedido'
        return formatDays(row.remainingDays)
      },
      header: 'Tempo Restante',
      sortable: true,
      tooltip: 'Dias restantes até o limite máximo de integralização',
    },
    {
      accessorKey: 'elapsedPercent',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        return (
          <div className="flex items-center gap-2">
            <div className="bg-muted h-1.5 w-full max-w-16 overflow-hidden rounded-full">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  level === 'critico' && 'bg-red-500',
                  level === 'atencao' && 'bg-amber-500',
                  level === 'normal' && 'bg-emerald-500',
                )}
                style={{ width: `${Math.min(100, row.elapsedPercent)}%` }}
              />
            </div>
            <span className="text-muted-foreground min-w-[3ch] text-[11px] tabular-nums">
              {row.elapsedPercent.toFixed(0)}%
            </span>
          </div>
        )
      },
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Tempo decorrido',
      sortable: true,
      tooltip: 'Percentual do tempo total de integralização já decorrido',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild className="size-8" size="icon" variant="ghost">
                <Link href={dynamicRoutes.estudante(row.student.id)}>
                  <Eye className="size-3.5" />
                  <span className="sr-only">Visualizar perfil do estudante</span>
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Visualizar perfil do estudante</TooltipContent>
          </Tooltip>
        </TooltipProvider>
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
    reportKey: 'tempo-integralizacao',
    title: 'Tempo de Integralização',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento do tempo de curso dos estudantes em relação ao limite máximo de integralização"
        title="Monitoramento de Tempo Integralização"
      />

      {/* Error banner */}
      {error && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      <FadeIn delay={50}>
        <ObservationCard>
          <p>
            Exibe todos os estudantes com seu progresso de tempo em relação ao{' '}
            <strong>limite máximo de integralização</strong> de cada curso. O limite máximo é o
            prazo final que o estudante tem para concluir o curso (ex: curso de 3 anos com limite de
            6 anos).
          </p>
          <p>
            Quanto mais próximo do limite, maior o risco de jubilamento. Considere ações de
            acompanhamento para estudantes nos níveis <strong>Atenção</strong> e{' '}
            <strong>Crítico</strong>.
          </p>
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatsCard
            description="Abaixo de 50% do limite"
            icon={Clock}
            title="Normal"
            tooltip="Estudantes com até 50% do tempo limite de integralização utilizado"
            value={stats.normal}
            variant="emerald"
          />
          <StatsCard
            description="Entre 50% e 75% do limite"
            icon={AlertTriangle}
            title="Atenção"
            tooltip="Estudantes entre 50% e 75% do tempo limite — precisam de acompanhamento"
            value={stats.atencao}
            variant="amber"
          />
          <StatsCard
            description="Acima de 75% do limite"
            icon={Gauge}
            title="Crítico"
            tooltip="Estudantes acima de 75% do tempo limite — risco de jubilamento"
            value={stats.critico}
            variant="red"
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <FilterBar
          customFilters={[
            {
              icon: BookOpen,
              label: 'Curso',
              onChange: setCourseFilter,
              options: filterOptions.courseOptions,
              placeholder: 'todos os cursos',
              value: courseFilter,
            },
            {
              icon: UserCheck,
              label: 'Situação',
              onChange: setSituacaoFilter,
              options: [
                { label: 'Todas as situações', value: 'all' },
                ...filterOptions.situacaoOptions,
              ],
              placeholder: 'Situação',
              value: situacaoFilter,
            },
            {
              icon: Signal,
              label: 'Nível',
              onChange: setLevelFilter,
              options: [
                { label: 'Todos os níveis', value: 'all' },
                { label: 'Normal (Abaixo de 50%)', value: 'normal' },
                { label: 'Atenção (Entre 50% e 75%)', value: 'atencao' },
                { label: 'Crítico (Acima de 75%)', value: 'critico' },
              ],
              placeholder: 'Nível',
              value: levelFilter,
            },
          ]}
          hasActiveFilters={
            search !== '' ||
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            situacaoFilter !== 'all' ||
            levelFilter !== 'all'
          }
          nameFilter={{ onChange: setSearch, value: search }}
          onClear={() => {
            setSearch('')
            setCourseFilter('all')
            setPeriodFilter('all')
            setSituacaoFilter('all')
            setLevelFilter('all')
          }}
          periodFilter={{
            onChange: setPeriodFilter,
            options: filterOptions.periodOptions,
            value: periodFilter,
          }}
        />
      </FadeIn>

      <FadeIn delay={200}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="tempo-integralizacao"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={refetch}
            refreshing={refetching}
          />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredData}
          emptyMessage={
            students.length === 0
              ? 'Nenhum estudante encontrado.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => `${row.student.id}-${row.vinculo.id}`}
          pageSize={PAGE_SIZE}
        />
      </FadeIn>
    </div>
  )
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDays(days: number): string {
  if (days <= 0) return 'Hoje'
  if (days === 1) return '1 dia'
  if (days < 30) return `${days} dias`
  const months = Math.floor(days / 30)
  const remainingDays = days % 30
  if (months === 1 && remainingDays === 0) return '1 mês'
  if (remainingDays === 0) return `${months} meses`
  if (months === 1) return `1 mês e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
  return `${months} meses e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
}
