'use client'

import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Clock,
  Flame,
  MinusCircle,
  UserCheck,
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

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { ObservationCard } from '@/components/observation-card'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FallbackIndicator, FallbackLegend } from '@/components/ui/fallback-indicator'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { ViewStudentButton } from '@/components/ui/view-student-button'
import { useApiCalendarios } from '@/hooks/use-api-calendarios'
import { useApiCursos } from '@/hooks/use-api-cursos'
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
  flattenStudentVinculos,
  formatDate,
  formatDays,
  formatPercent,
  formatPercentValue,
  rotuloCursoComMatriz,
} from '@/lib/utils'

const MIN_INTEGRALIZATION = 50
const PAGE_SIZE = 10

interface PrazoRiscoInfo {
  courseEndDate: Date
  daysOverdue: number
  periodoEntrada: string
  student: Student
  usedFallback: boolean
  usedTolerance: boolean
  vinculo: StudentEnrollment
}

interface RiscoPrazoContentProps {
  cursos: Curso[]
  initialCalendarios: CalendarioSemestre[]
  /** Structured API error from the initial calendars fetch */
  initialCalendariosError?: ApiError | null
  /** Structured API error from the initial courses fetch */
  initialCursosError?: ApiError | null
  /** Structured API error from the initial students fetch */
  initialStudentsError?: ApiError | null
  students: Student[]
}

export function RiscoPrazoContent({
  cursos: initialCursos,
  initialCalendarios,
  initialCalendariosError,
  initialCursosError,
  initialStudentsError,
  students: initialStudents,
}: RiscoPrazoContentProps) {
  const {
    error: studentsError,
    errorDetails: studentsErrorDetails,
    errorMessage: studentsErrorMessage,
    loading: refetchingStudents,
    refetch: refetchStudents,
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

  const {
    cursos,
    error: cursosError,
    errorDetails: cursosErrorDetails,
    errorMessage: cursosErrorMessage,
    loading: refetchingCursos,
    refetch: refetchCursos,
  } = useApiCursos({ initialCursos, initialError: initialCursosError })

  const error = studentsError || cursosError || calendariosError

  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))
  const [situacaoFilter, setSituacaoFilter] = useQueryState(
    'situacao',
    parseAsString.withDefault('all'),
  )

  // Build a course map for lookups by cursoId (same pattern as mock version)
  const cursoMap = useMemo(() => {
    return new Map(cursos.map((c) => [c.id, c]))
  }, [cursos])

  // Opções do filtro-mestre curso (lista completa, derivada de todos os
  // vínculos). Cada matriz do mesmo curso é uma opção separada, identificada
  // pelo código da matriz no rótulo.
  const courseOptions = useMemo(() => {
    const cursos = new Map(
      flattenStudentVinculos(students).map((row) => [row.vinculo.curso.id, row.vinculo.curso]),
    )
    return [...cursos.values()]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.matrizVinculo - b.matrizVinculo)
      .map((c) => ({ label: rotuloCursoComMatriz(c), value: c.id }))
  }, [students])

  /**
   * Calcula as datas de fim de prazo normal e limite usando o calendário acadêmico real.
   *
   * Lógica:
   * 1. Tenta encontrar o semestre de ingresso do estudante no calendário
   * 2. Avança N semestres (`prazoIntegralizacaoSemestres`) para obter a data de fim do prazo normal
   * 3. Avança M semestres (`prazoLimiteIntegralizacaoSemestres`) para obter a data limite
   * 4. Se o calendário não tiver dados suficientes, usa fallback: `dataIngresso + N × 6 meses`
   */
  const riscoData = useMemo(() => {
    const allRows = flattenStudentVinculos(students)
    const now = new Date()
    const result: PrazoRiscoInfo[] = []

    for (const row of allRows) {
      // Look up course from the standalone course map if possible, fall back to embedded data
      const course = cursoMap.get(row.vinculo.cursoId) ?? row.vinculo.curso

      const ingressDate = new Date(row.vinculo.dataIngresso)

      // ── Tentativa 1: Cálculo baseado no calendário acadêmico ──
      let courseEndDate: Date | null = null
      let courseLimitDate: Date | null = null
      let usedFallback = false
      let usedTolerance = false

      if (calendarios.length > 0) {
        const prazoResult = advanceSemesters(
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
          (!prazoResult.error && prazoResult.usedTolerance) ||
          (!limiteResult.error && limiteResult.usedTolerance)

        if (!prazoResult.error && prazoResult.endDate) {
          courseEndDate = prazoResult.endDate
        }
        if (!limiteResult.error && limiteResult.endDate) {
          courseLimitDate = limiteResult.endDate
        }
      }

      // ── Fallback: Cálculo baseado em meses (jeito antigo) ──
      if (!courseEndDate) {
        courseEndDate = new Date(ingressDate)
        courseEndDate.setMonth(courseEndDate.getMonth() + course.prazoIntegralizacaoSemestres * 6)
        usedFallback = true
      }
      if (!courseLimitDate) {
        courseLimitDate = new Date(ingressDate)
        courseLimitDate.setMonth(
          courseLimitDate.getMonth() + course.prazoLimiteIntegralizacaoSemestres * 6,
        )
        usedFallback = true
      }

      if (
        // Já ultrapassou o prazo normal
        now > courseEndDate &&
        // Menos de 50% de integralização
        (row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0) < MIN_INTEGRALIZATION &&
        // Ainda não atingiu o prazo limite máximo (senão já estaria jubilado)
        now < courseLimitDate
      ) {
        const daysOverdue = Math.round(
          (now.getTime() - courseEndDate.getTime()) / (1000 * 60 * 60 * 24),
        )
        result.push({
          courseEndDate,
          daysOverdue,
          periodoEntrada: row.vinculo.periodoEntrada,
          student: row.student,
          usedFallback,
          usedTolerance,
          vinculo: row.vinculo,
        })
      }
    }

    result.sort((a, b) => b.daysOverdue - a.daysOverdue)

    return result
  }, [calendarios, cursoMap, students])

  // Filtros em cascata: o curso é o filtro-mestre (sempre listado por completo);
  // período e situação mostram apenas valores que coexistem com a combinação atual
  // entre os estudantes em risco, evitando combinações vazias.
  const campos = useMemo<Array<FiltroCascataCampo<PrazoRiscoInfo>>>(
    () => [
      { getValue: (row) => row.vinculo.curso.id, key: 'curso' },
      { getValue: (row) => row.periodoEntrada, key: 'periodo' },
      { getValue: (row) => row.vinculo.situacao, key: 'situacao' },
    ],
    [],
  )

  const filtros = useMemo(
    () => ({ curso: courseFilter, periodo: periodFilter, situacao: situacaoFilter }),
    [courseFilter, periodFilter, situacaoFilter],
  )

  const setters = useMemo(
    () => ({ periodo: setPeriodFilter, situacao: setSituacaoFilter }),
    [setPeriodFilter, setSituacaoFilter],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: riscoData,
    setters,
  })

  const filteredData = useMemo(() => {
    return riscoData.filter((info) => {
      if (search && !info.student.nome.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (courseFilter !== 'all' && info.vinculo.curso.id !== courseFilter) return false
      if (periodFilter !== 'all' && info.periodoEntrada !== periodFilter) return false
      if (situacaoFilter !== 'all' && info.vinculo.situacao !== situacaoFilter) return false
      return true
    })
  }, [riscoData, search, courseFilter, periodFilter, situacaoFilter])

  // Total de matrículas ativas no sistema (para calcular %)
  const totalMatriculas = useMemo(() => flattenStudentVinculos(students).length, [students])

  const stats = useMemo(() => {
    const data = filteredData
    const total = data.length

    // Pior caso: maior número de dias excedidos
    const worstCase = total > 0 ? Math.max(...data.map((s) => s.daysOverdue)) : 0

    // Integralização < 25%
    const below25 = data.filter(
      (s) => (s.vinculo.integralizacaoPorcentagemDisciplinas ?? 0) < 25,
    ).length

    const avgIntegralization =
      total > 0
        ? data.reduce((acc, s) => acc + (s.vinculo.integralizacaoPorcentagemDisciplinas ?? 0), 0) /
          total
        : null

    return {
      avgIntegralization,
      below25,
      total,
      worstCase,
    }
  }, [filteredData])

  const columns: Column<PrazoRiscoInfo>[] = [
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
      accessorKey: 'courseEndDate',
      cell: (row) => formatDate(row.courseEndDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.courseEndDate,
      exportType: 'date',
      header: 'Fim do Prazo Normal',
      tooltip: 'Data em que o prazo normal de conclusão do curso foi atingido',
    },
    {
      accessorKey: 'daysOverdue',
      cell: (row) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
          <CalendarClock className="size-3" />
          Há {formatDays(row.daysOverdue, '0 dias')}
        </span>
      ),
      exportAccessor: (row) => `Há ${formatDays(row.daysOverdue, '0 dias')}`,
      header: 'Tempo Excedido',
      sortable: true,
      tooltip: 'Há quanto tempo o prazo normal do curso foi ultrapassado',
    },
    {
      accessorKey: 'integralizacao',
      cell: (row) => (
        <IntegralizationBar value={row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0} />
      ),
      exportAccessor: (row) => row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0,
      tooltip: 'Percentual de disciplinas integralizadas pelo estudante',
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
    reportKey: 'risco-de-prazo',
    title: 'Risco de Prazo',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        description="Estudantes que excederam o prazo normal do curso com menos de 50% de integralização"
        title="Risco de Ultrapassar o Prazo Máximo de Integralização"
      />

      {/* Error banner */}
      {error && (
        <ErrorBanner
          error={studentsErrorDetails || cursosErrorDetails || calendariosErrorDetails}
          loading={refetchingStudents || refetchingCursos || refetchingCalendarios}
          message={
            !studentsErrorDetails && !cursosErrorDetails && !calendariosErrorDetails
              ? studentsErrorMessage || cursosErrorMessage || calendariosErrorMessage
              : undefined
          }
          onRetry={() => {
            if (studentsError) void refetchStudents()
            if (cursosError) void refetchCursos()
            if (calendariosError) void refetchCalendarios()
          }}
        />
      )}

      <FadeIn delay={50}>
        <ObservationCard>
          <p>
            Lista os estudantes <strong>cursando</strong> que já ultrapassaram o{' '}
            <strong>prazo normal de conclusão</strong> do curso e possuem menos de{' '}
            <strong>50% de integralização</strong> das disciplinas.
          </p>
          <p>
            Esses estudantes estão em risco de não conseguirem concluir o curso dentro do limite
            máximo, sendo candidatos a jubilamento. Recomenda-se acompanhamento prioritário pela
            coordenação.
          </p>
          <p className="text-muted-foreground mt-2 text-xs">
            <strong>Cálculo das datas:</strong> O sistema tenta usar o{' '}
            <strong>calendário acadêmico</strong> (semestres cadastrados) para determinar com
            precisão a data de fim do prazo normal e do prazo limite de cada matrícula. Caso o
            calendário não tenha semestres suficientes ou o semestre de ingresso não esteja
            cadastrado, utiliza o cálculo tradicional baseado em{' '}
            <strong>meses (data de ingresso + N × 6 meses)</strong> como estimativa.
          </p>
          <FallbackLegend
            fallbackText={LEGEND_FALLBACK_TEXT_MATRICULA}
            subject={LEGEND_SUBJECT_MATRICULA}
          />
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatsCard
            description="estudantes com prazo excedido"
            icon={AlertTriangle}
            title="Total em Risco"
            tooltip="Estudantes que excederam o prazo normal do curso com menos de 50% de integralização"
            value={stats.total}
            variant="amber"
          />
          <StatsCard
            description={`${stats.below25} com menos de 25% de integralização`}
            icon={MinusCircle}
            title="Integralização < 25%"
            tooltip="Estudantes em risco com menos de 25% das disciplinas integralizadas — situação mais crítica"
            value={stats.below25}
            variant="red"
          />
          <StatsCard
            description={`${formatPercent(stats.total, totalMatriculas, 1)} das ${totalMatriculas} matrículas ativas`}
            icon={BarChart3}
            title="% do Total de Matrículas"
            tooltip="Proporção de matrículas em risco em relação ao total de matrículas ativas no sistema"
            value={formatPercent(stats.total, totalMatriculas, 1)}
            variant="violet"
          />
          <StatsCard
            description={
              stats.avgIntegralization != null
                ? `média de ${formatPercentValue(stats.avgIntegralization, 1)} de integralização`
                : '—'
            }
            icon={Clock}
            title="Média de Integralização"
            tooltip="Média do percentual de disciplinas integralizadas entre os estudantes em risco"
            value={
              stats.avgIntegralization != null
                ? formatPercentValue(stats.avgIntegralization, 1)
                : '—'
            }
            variant="blue"
          />
          <StatsCard
            description={stats.worstCase > 0 ? formatDays(stats.worstCase) : '—'}
            icon={Flame}
            title="Pior Caso"
            tooltip="Maior tempo de prazo excedido entre os estudantes em risco"
            value={stats.worstCase > 0 ? formatDays(stats.worstCase) : '—'}
            variant="red"
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <FilterBar
          courseFilter={{
            onChange: setCourseFilter,
            options: courseOptions,
            value: courseFilter,
          }}
          customFilters={[
            {
              allLabel: 'Todas as situações',
              icon: UserCheck,
              label: 'Situação',
              onChange: setSituacaoFilter,
              options: opcoesCascata.situacao,
              placeholder: 'Situação',
              value: situacaoFilter,
            },
          ]}
          hasActiveFilters={
            search !== '' ||
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            situacaoFilter !== 'all'
          }
          nameFilter={{ onChange: setSearch, value: search }}
          onClear={() => {
            setSearch('')
            setCourseFilter('all')
            setPeriodFilter('all')
            setSituacaoFilter('all')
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
            fileName="risco-de-prazo"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={() => {
              void refetchStudents()
              void refetchCursos()
              void refetchCalendarios()
            }}
            refreshing={refetchingStudents || refetchingCursos || refetchingCalendarios}
          />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredData}
          emptyMessage={
            students.length === 0
              ? 'Nenhum estudante em risco encontrado.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => `${row.student.id}-${row.vinculo.id}`}
          pageSize={PAGE_SIZE}
        />
      </FadeIn>
    </div>
  )
}
