'use client'

import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Clock,
  Gauge,
  Signal,
  UserCheck,
  Users,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { FiltroCascataCampo } from '@/lib/cascata'
import type { CalendarioSemestre } from '@/types'
import type {
  ApiCursoDTO as Curso,
  ApiEstudanteDTO as Student,
  ApiMatriculaDTO as StudentEnrollment,
} from '@/types/api'

import { SituationBadge } from '@/components/estudantes/situation-badge'
import { ObservationCard } from '@/components/observation-card'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FallbackIndicator, FallbackLegend } from '@/components/ui/fallback-indicator'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { getLevelFromPercent, LEVEL_LABELS, LevelBadge } from '@/components/ui/level-badge'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { ViewStudentButton } from '@/components/ui/view-student-button'
import { useApiCalendarios } from '@/hooks/use-api-calendarios'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { ORDENACAO_PERIODO_DESC, useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { advanceSemesters } from '@/lib/calendario-utils'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import {
  LEGEND_FALLBACK_TEXT_MATRICULA,
  LEGEND_SUBJECT_MATRICULA,
  TOOLTIP_FALLBACK_MATRICULA,
  TOOLTIP_TOLERANCIA_MATRICULA,
} from '@/lib/fallback-messages'
import {
  cn,
  flattenStudentVinculos,
  formatDate,
  formatDays,
  formatPercentValue,
  rotuloCursoComMatriz,
} from '@/lib/utils'

interface TempoIntegralizacaoContentProps {
  initialCalendarios: CalendarioSemestre[]
  /** Structured API error from the initial calendars fetch */
  initialCalendariosError?: ApiError | null
  /** Structured API error from the initial students fetch */
  initialStudentsError?: ApiError | null
  students: Student[]
}

interface TimeMonitorInfo {
  course: Curso
  courseEndDate: Date
  elapsedPercent: number
  ingressDate: Date
  limitEndDate: Date
  periodoEntrada: string
  remainingDays: number
  student: Student
  totalDays: number
  usedFallback: boolean
  usedTolerance: boolean
  vinculo: StudentEnrollment
}

const PAGE_SIZE = 10

export function TempoIntegralizacaoContent({
  initialCalendarios,
  initialCalendariosError,
  initialStudentsError,
  students: initialStudents,
}: TempoIntegralizacaoContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
    students,
  } = useApiStudents({ initialError: initialStudentsError, initialStudents })

  const {
    calendarios,
    error: calendariosError,
    errorDetails: calendariosErrorDetails,
    errorMessage: calendariosErrorMessage,
    loading: refetchingCalendarios,
    refetch: refetchCalendarios,
  } = useApiCalendarios({ initialCalendarios, initialError: initialCalendariosError })

  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))
  const [levelFilter, setLevelFilter] = useQueryState('nivel', parseAsString.withDefault('all'))
  const [situacaoFilter, setSituacaoFilter] = useQueryState(
    'situacao',
    parseAsString.withDefault('all'),
  )

  const combinedError = error || calendariosError

  // Opções do filtro-mestre curso (lista completa, derivada dos vínculos). Cada
  // matriz do mesmo curso é uma opção separada, identificada pelo código da
  // matriz no rótulo.
  const courseOptions = useMemo(() => {
    const cursos = new Map(
      flattenStudentVinculos(students).map((row) => [row.vinculo.curso.id, row.vinculo.curso]),
    )
    return [...cursos.values()]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.matrizVinculo - b.matrizVinculo)
      .map((c) => ({ label: rotuloCursoComMatriz(c), value: c.id }))
  }, [students])

  const monitorData = useMemo(() => {
    const allRows = flattenStudentVinculos(students)
    const now = new Date()
    const result: TimeMonitorInfo[] = []

    for (const row of allRows) {
      const course = row.vinculo.curso

      const ingressDate = new Date(row.vinculo.dataIngresso)

      // ── Tentativa 1: Cálculo baseado no calendário acadêmico ──
      let courseEndDate: Date
      let limitEndDate: Date
      let usedFallback = false
      let usedTolerance = false

      if (calendarios.length > 0) {
        const normalResult = advanceSemesters(
          ingressDate,
          calendarios,
          course.prazoIntegralizacaoSemestres,
        )
        const limiteResult = advanceSemesters(
          ingressDate,
          calendarios,
          course.prazoLimiteIntegralizacaoSemestres,
        )

        usedTolerance =
          (!normalResult.error && normalResult.usedTolerance) ||
          (!limiteResult.error && limiteResult.usedTolerance)

        if (!normalResult.error && normalResult.endDate) {
          courseEndDate = normalResult.endDate
        } else {
          courseEndDate = new Date(ingressDate)
          courseEndDate.setMonth(courseEndDate.getMonth() + course.prazoIntegralizacaoSemestres * 6)
          usedFallback = true
        }

        if (!limiteResult.error && limiteResult.endDate) {
          limitEndDate = limiteResult.endDate
        } else {
          limitEndDate = new Date(ingressDate)
          limitEndDate.setMonth(
            limitEndDate.getMonth() + course.prazoLimiteIntegralizacaoSemestres * 6,
          )
          usedFallback = true
        }
      } else {
        // ── Fallback: sem calendário → usa cálculo baseado em meses ──
        courseEndDate = new Date(ingressDate)
        courseEndDate.setMonth(courseEndDate.getMonth() + course.prazoIntegralizacaoSemestres * 6)

        limitEndDate = new Date(ingressDate)
        limitEndDate.setMonth(
          limitEndDate.getMonth() + course.prazoLimiteIntegralizacaoSemestres * 6,
        )
        usedFallback = true
      }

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
        courseEndDate,
        elapsedPercent,
        ingressDate,
        limitEndDate,
        periodoEntrada: row.vinculo.periodoEntrada,
        remainingDays,
        student: row.student,
        totalDays,
        usedFallback,
        usedTolerance,
        vinculo: row.vinculo,
      })
    }

    result.sort((a, b) => b.elapsedPercent - a.elapsedPercent)

    return result
  }, [calendarios, students])

  // Filtros em cascata: o curso é o filtro-mestre (sempre listado por completo);
  // período, situação e nível mostram apenas valores que coexistem com a
  // combinação atual, evitando combinações vazias.
  const campos = useMemo<Array<FiltroCascataCampo<TimeMonitorInfo>>>(
    () => [
      { getValue: (row) => row.vinculo.curso.id, key: 'curso' },
      { getValue: (row) => row.periodoEntrada, key: 'periodo' },
      { getValue: (row) => row.vinculo.situacao, key: 'situacao' },
      { getValue: (row) => getLevelFromPercent(row.elapsedPercent), key: 'nivel' },
    ],
    [],
  )

  const filtros = useMemo(
    () => ({
      curso: courseFilter,
      nivel: levelFilter,
      periodo: periodFilter,
      situacao: situacaoFilter,
    }),
    [courseFilter, levelFilter, periodFilter, situacaoFilter],
  )

  const setters = useMemo(
    () => ({ nivel: setLevelFilter, periodo: setPeriodFilter, situacao: setSituacaoFilter }),
    [setLevelFilter, setPeriodFilter, setSituacaoFilter],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: monitorData,
    setters,
  })

  const filteredData = useMemo(() => {
    return monitorData.filter((info) => {
      if (search && !info.student.nome.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (courseFilter !== 'all' && info.vinculo.curso.id !== courseFilter) return false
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
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">{row.student.nome}</span>
          {(row.usedFallback || row.usedTolerance) && (
            <FallbackIndicator
              tooltip={row.usedFallback ? TOOLTIP_FALLBACK_MATRICULA : TOOLTIP_TOLERANCIA_MATRICULA}
            />
          )}
        </div>
      ),
      exportAccessor: (row) => row.student.nome,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome,
      tooltip: 'Nome do estudante',
    },
    {
      accessorKey: 'vinculo.codigoMatricula',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.vinculo.codigoMatricula}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.vinculo.codigoMatricula,
      header: 'Matrícula',
      sortable: true,
      sortValue: (row) => row.vinculo.codigoMatricula,
      tooltip: 'Código da matrícula do estudante',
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
      // accessorKey é a chave única da coluna no DataTable (e o identificador de
      // ordenação). Como o nível é derivado de elapsedPercent — campo já usado
      // pela coluna 'Tempo decorrido' — mantém-se a chave 'nivel', sem colidir.
      accessorKey: 'nivel',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        return <LevelBadge level={level} size="sm" />
      },
      exportAccessor: (row) => LEVEL_LABELS[getLevelFromPercent(row.elapsedPercent)],
      header: 'Nível',
      tooltip: 'Nível de risco baseado no percentual de tempo já decorrido',
    },
    {
      accessorKey: 'ingressDate',
      cell: (row) => formatDate(row.ingressDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.ingressDate,
      exportType: 'date',
      header: 'Ingresso',
      tooltip: 'Data de ingresso do estudante no curso',
    },
    {
      accessorKey: 'courseEndDate',
      cell: (row) => formatDate(row.courseEndDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.courseEndDate,
      exportType: 'date',
      header: 'Prazo Normal',
      tooltip: 'Data do prazo normal de conclusão do curso',
    },
    {
      accessorKey: 'limitEndDate',
      cell: (row) => formatDate(row.limitEndDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.limitEndDate,
      exportType: 'date',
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
              {formatPercentValue(row.elapsedPercent, 0)}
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
      cell: (row) => <ViewStudentButton matriculaId={row.vinculo.id} studentId={row.student.id} />,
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

  if (students.length === 0 && !combinedError) {
    return (
      <div className="space-y-6">
        <PageHeader
          description="Acompanhamento do tempo de curso dos estudantes em relação ao limite máximo de integralização"
          title="Monitoramento de Tempo Integralização"
        />
        <ImportEmptyState
          description="Importe um relatório de matrículas para começar."
          icon={Users}
          tab="matriculas"
          title="Nenhum estudante encontrado"
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento do tempo de curso dos estudantes em relação ao limite máximo de integralização"
        title="Monitoramento de Tempo Integralização"
      />

      {/* Error banner */}
      {combinedError && (
        <ErrorBanner
          error={errorDetails || calendariosErrorDetails}
          loading={refetching || refetchingCalendarios}
          message={
            !errorDetails && !calendariosErrorDetails
              ? errorMessage || calendariosErrorMessage
              : undefined
          }
          onRetry={() => {
            if (error) void refetch()
            if (calendariosError) void refetchCalendarios()
          }}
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
          <p className="text-muted-foreground mt-2 text-xs">
            <strong>Cálculo das datas:</strong> O sistema tenta usar o{' '}
            <strong>calendário acadêmico</strong> (semestres cadastrados) para determinar com
            precisão as datas de prazo normal e limite máximo. Caso o calendário não tenha semestres
            suficientes ou o semestre de ingresso não esteja cadastrado, utiliza o cálculo
            tradicional baseado em <strong>meses (data de ingresso + N × 6 meses)</strong> como
            estimativa.
          </p>
          <FallbackLegend
            fallbackText={LEGEND_FALLBACK_TEXT_MATRICULA}
            subject={LEGEND_SUBJECT_MATRICULA}
          />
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
              allLabel: 'Todos os cursos',
              icon: BookOpen,
              label: 'Curso',
              onChange: setCourseFilter,
              options: courseOptions,
              placeholder: 'Curso',
              value: courseFilter,
            },
            {
              allLabel: 'Todas as situações',
              icon: UserCheck,
              label: 'Situação',
              onChange: setSituacaoFilter,
              options: opcoesCascata.situacao,
              placeholder: 'Situação',
              value: situacaoFilter,
            },
            {
              allLabel: 'Todos os níveis',
              icon: Signal,
              label: 'Nível',
              onChange: setLevelFilter,
              options: opcoesCascata.nivel.map((opt) => ({
                label:
                  opt.value === 'normal'
                    ? 'Normal (Abaixo de 50%)'
                    : opt.value === 'atencao'
                      ? 'Atenção (Entre 50% e 75%)'
                      : 'Crítico (Acima de 75%)',
                value: opt.value,
              })),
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
            options: opcoesCascata.periodo,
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
            onRefresh={() => {
              void refetch()
              void refetchCalendarios()
            }}
            refreshing={refetching || refetchingCalendarios}
          />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredData}
          emptyMessage={
            students.length === 0
              ? 'Nenhum estudante encontrado. Importe um relatório de matrículas para começar.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => `${row.student.id}-${row.vinculo.id}`}
          pageSize={PAGE_SIZE}
        />
      </FadeIn>
    </div>
  )
}
