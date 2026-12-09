'use client'

import {
  AlertTriangle,
  Ban,
  Calendar,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Clock,
  HelpCircle,
  ListFilter,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { FiltroCascataCampo } from '@/lib/cascata'
import type { CalendarioSemestre } from '@/types'
import type { ApiEstudanteDTO as Student, ApiMatriculaDTO as StudentEnrollment } from '@/types/api'

import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FallbackIndicator } from '@/components/ui/fallback-indicator'
import { FilterBar } from '@/components/ui/filter-bar'
import { StatsCard } from '@/components/ui/stats-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { ViewStudentButton } from '@/components/ui/view-student-button'
import { useExport } from '@/hooks/use-export'
import { ORDENACAO_PERIODO_DESC, useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { findSemestreByDate, isSequentialSemestre, toDateOnly } from '@/lib/calendario-utils'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import {
  TOOLTIP_FALLBACK_TRANCAMENTO,
  TOOLTIP_TOLERANCIA_TRANCAMENTO,
} from '@/lib/fallback-messages'
import {
  cn,
  flattenStudentVinculos,
  formatDate,
  formatDays,
  formatNumber,
  formatPercent,
  rotuloCursoComMatriz,
} from '@/lib/utils'

const EXPIRING_SOON_DAYS = 30
const FALLBACK_TRANCAMENTO_MONTHS = 12 // 2 semestres estimados como fallback

/** Rótulos de exibição do status de trancamento. */
const STATUS_LABELS = { active: 'Ativo', expired: 'Expirado', expiring: 'Expirando' } as const

interface SuspensionProgressBarProps {
  elapsedDays: number
  status: SuspensionStatus
  totalDays: number
}

type SuspensionStatus = 'active' | 'expired' | 'expiring'

interface SuspensionTableProps {
  /** Callback to refresh data from the API */
  onRefresh?: () => void
  /** Whether a refresh is in progress */
  refreshing?: boolean
  semestres: CalendarioSemestre[]
  students: Student[]
}

/**
 * Each row represents a single trancado vínculo.
 * A student with multiple trancado vínculos will appear multiple times.
 */
interface SuspensionVinculoRow {
  elapsedDays: number
  endDate: Date
  remainingDays: number
  rowKey: string
  /** null when calculation succeeded, or a message explaining why it failed */
  semestreError: null | string
  semestreFim: string
  semestreInicio: string
  startDate: Date
  status: SuspensionStatus
  student: Student
  totalDays: number
  usedFallback: boolean
  usedTolerance: boolean
  vinculo: StudentEnrollment
}

export function SuspensionTable({
  onRefresh,
  refreshing,
  semestres,
  students,
}: SuspensionTableProps) {
  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [semestreFilter, setSemestreFilter] = useQueryState(
    'semestre',
    parseAsString.withDefault('all'),
  )
  const [statusFilter, setStatusFilter] = useQueryState('status', parseAsString.withDefault('all'))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))

  /** Flatten all vínculos, then keep only Trancado and compute suspension info */
  const suspensionData = useMemo(() => {
    return flattenStudentVinculos(students)
      .filter((row) => row.vinculo.situacao === 'Trancado')
      .map((row) => {
        const info = getSuspensionInfoFromDate(row.vinculo.ultimaModificacaoStatus, semestres)
        return {
          ...info,
          rowKey: row.rowKey,
          student: row.student,
          vinculo: row.vinculo,
        }
      })
  }, [semestres, students])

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

  // Filtros em cascata: o curso é o filtro-mestre (sempre listado por completo);
  // período, semestre inicial e status mostram apenas valores que coexistem com a
  // combinação atual entre os trancamentos, evitando combinações vazias.
  const campos = useMemo<Array<FiltroCascataCampo<SuspensionVinculoRow>>>(
    () => [
      { getValue: (row) => row.vinculo.curso.id, key: 'curso' },
      { getValue: (row) => row.vinculo.periodoEntrada, key: 'periodo' },
      { getValue: (row) => row.semestreInicio, key: 'semestre' },
      { getValue: (row) => row.status, key: 'status' },
    ],
    [],
  )

  const filtros = useMemo(
    () => ({
      curso: courseFilter,
      periodo: periodFilter,
      semestre: semestreFilter,
      status: statusFilter,
    }),
    [courseFilter, periodFilter, semestreFilter, statusFilter],
  )

  const setters = useMemo(
    () => ({ periodo: setPeriodFilter, semestre: setSemestreFilter, status: setStatusFilter }),
    [setPeriodFilter, setSemestreFilter, setStatusFilter],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: suspensionData,
    setters,
  })

  // Semestres iniciais disponíveis para o filtro, excluindo valores de cálculo
  // ("—" sem data e "Estimado" do fallback)
  const semestreOptions = useMemo(() => {
    return opcoesCascata.semestre
      .map((opt) => opt.value)
      .filter((v) => v !== '—' && v !== 'Estimado')
      .sort((a, b) => b.localeCompare(a))
      .map((s) => ({ label: s, value: s }))
  }, [opcoesCascata.semestre])

  const filteredData = useMemo(() => {
    return suspensionData.filter((info) => {
      if (search && !info.student.nome.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (semestreFilter !== 'all' && info.semestreInicio !== semestreFilter) return false
      if (statusFilter !== 'all' && info.status !== statusFilter) return false
      if (courseFilter !== 'all' && info.vinculo.curso.id !== courseFilter) return false
      if (periodFilter !== 'all' && info.vinculo.periodoEntrada !== periodFilter) return false
      return true
    })
  }, [suspensionData, search, semestreFilter, statusFilter, courseFilter, periodFilter])

  // Sort: expiring first, then active (by remaining days asc), then expired (by overdue days desc)
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const statusOrder = { active: 2, expired: 1, expiring: 0 }
      const aOrder = statusOrder[a.status]
      const bOrder = statusOrder[b.status]
      if (aOrder !== bOrder) return aOrder - bOrder
      return a.remainingDays - b.remainingDays
    })
  }, [filteredData])

  // Stats
  const stats = useMemo(() => {
    const active = filteredData.filter((s) => s.status === 'active').length
    const expiring = filteredData.filter((s) => s.status === 'expiring').length
    const expired = filteredData.filter((s) => s.status === 'expired').length
    return { active, expired, expiring, total: filteredData.length }
  }, [filteredData])

  const columns: Column<SuspensionVinculoRow>[] = [
    {
      accessorKey: 'student.nome',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">{row.student.nome}</span>
          {(row.usedFallback || row.usedTolerance) && (
            <FallbackIndicator
              tooltip={
                row.usedFallback ? TOOLTIP_FALLBACK_TRANCAMENTO : TOOLTIP_TOLERANCIA_TRANCAMENTO
              }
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
      accessorKey: 'vinculo.curso',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">{row.vinculo.curso.nome}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-50 truncate',
      exportAccessor: (row) => row.vinculo.curso.nome,
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.vinculo.curso.nome,
      tooltip: 'Curso ao qual o estudante está vinculado',
    },
    {
      accessorKey: 'status',
      cell: (row) => {
        const styles = {
          active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
          expired: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
          expiring: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
        }
        const labels = STATUS_LABELS
        const icons = { active: CheckCircle2, expired: Ban, expiring: AlertTriangle }
        const Icon = icons[row.status]

        return (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
              styles[row.status],
            )}
          >
            <Icon className="size-3" />
            {labels[row.status]}
          </span>
        )
      },
      exportAccessor: (row) => STATUS_LABELS[row.status],
      header: 'Situação',
      tooltip: 'Situação atual do trancamento (Ativo, Expirando ou Expirado)',
    },
    {
      accessorKey: 'vinculo.ultimaModificacaoStatus',
      cell: (row) => {
        if (!row.vinculo.ultimaModificacaoStatus) {
          return <span className="text-muted-foreground text-xs">—</span>
        }
        return (
          <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
            <Calendar className="size-3" />
            {formatDate(new Date(toDateOnly(row.vinculo.ultimaModificacaoStatus) + 'T12:00:00'))}
          </span>
        )
      },
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => row.vinculo.ultimaModificacaoStatus,
      exportType: 'date',
      header: 'Data do Trancamento',
      sortable: true,
      sortValue: (row) => row.vinculo.ultimaModificacaoStatus ?? '',
      tooltip: 'Data em que o trancamento da matrícula foi realizado',
    },
    {
      accessorKey: 'semestreInicio',
      cell: (row) => {
        if (row.semestreError) {
          return (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="inline-flex cursor-help items-center gap-2">
                    <HelpCircle className="text-muted-foreground/40 size-3.5 shrink-0" />
                    <span className="text-muted-foreground/40 text-xs italic">
                      {row.semestreError}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent className="max-w-56 text-xs" side="top">
                  Cadastre o semestre faltante no calendário para calcular a vigência do
                  trancamento.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )
        }

        // Sem data de trancamento
        if (row.semestreInicio === '—') {
          return <span className="text-muted-foreground text-xs">—</span>
        }

        return (
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex cursor-default flex-col gap-0.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <CalendarRange className="text-muted-foreground size-3" />
                    {row.semestreInicio} → {row.semestreFim}
                  </span>
                  <span className="text-muted-foreground text-[10px]">
                    {formatDate(row.startDate)} — {formatDate(row.endDate)}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent className="text-xs" side="top">
                <p>
                  <span className="font-medium">Início:</span> {formatDate(row.startDate)} (
                  {row.semestreInicio})
                </p>
                <p>
                  <span className="font-medium">Término:</span> {formatDate(row.endDate)} (
                  {row.semestreFim})
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )
      },
      className: 'hidden sm:table-cell',
      exportAccessor: (row) =>
        row.semestreError ? row.semestreError : `${row.semestreInicio} → ${row.semestreFim}`,
      header: 'Período',
      sortable: true,
      tooltip: 'Período letivo de início e término da vigência do trancamento',
    },
    {
      accessorKey: 'remainingDays',
      cell: (row) => {
        if (row.semestreError) {
          return (
            <span className="text-muted-foreground/40 inline-flex items-center gap-1 text-xs italic">
              <HelpCircle className="size-3" />
              Indisponível
            </span>
          )
        }

        // Sem data de trancamento
        if (row.semestreInicio === '—') {
          return <span className="text-muted-foreground text-xs">—</span>
        }

        return (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-xs font-medium',
              row.status === 'expired' && 'text-red-600 dark:text-red-400',
              row.status === 'expiring' && 'text-amber-600 dark:text-amber-400',
              row.status === 'active' && 'text-emerald-600 dark:text-emerald-400',
            )}
          >
            <CalendarClock className="size-3" />
            {row.status === 'expired'
              ? `Expirado ${formatDays(row.elapsedDays - row.totalDays)}`
              : formatDays(row.remainingDays)}
          </span>
        )
      },
      exportAccessor: (row) => {
        if (row.semestreError) return row.semestreError
        if (row.status === 'expired') {
          return `Expirado ${formatDays(row.elapsedDays - row.totalDays)}`
        }
        return formatDays(row.remainingDays)
      },
      header: 'Tempo Restante',
      sortable: true,
      tooltip: 'Dias restantes para o fim do período de trancamento',
    },
    {
      accessorKey: 'elapsedDays',
      cell: (row) => {
        if (row.semestreError) {
          return (
            <span className="text-muted-foreground/40 inline-flex items-center gap-1 text-xs italic">
              <HelpCircle className="size-3" />—
            </span>
          )
        }

        // Sem data de trancamento
        if (row.semestreInicio === '—') {
          return <span className="text-muted-foreground text-xs">—</span>
        }

        return (
          <SuspensionProgressBar
            elapsedDays={row.elapsedDays}
            status={row.status}
            totalDays={row.totalDays}
          />
        )
      },
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => {
        if (row.semestreError) return row.semestreError
        return Math.max(0, Math.min(100, Math.round((row.elapsedDays / row.totalDays) * 100)))
      },
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Tempo decorrido',
      tooltip: 'Percentual do tempo de trancamento já decorrido',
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
    data: sortedData,
    reportKey: 'trancamentos',
    title: 'Trancamentos',
  })

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description={`${formatNumber(stats.total)} trancamento${stats.total !== 1 ? 's' : ''} no período`}
            icon={Clock}
            title="Total"
            tooltip="Total de trancamentos ativos no período"
            value={stats.total}
          />
          <StatsCard
            description={`${formatPercent(stats.active, stats.total)} dos trancamentos`}
            icon={CheckCircle2}
            title="Ativos"
            tooltip="Trancamentos dentro do prazo regular"
            value={stats.active}
            variant="emerald"
          />
          <StatsCard
            description={`${formatPercent(stats.expiring, stats.total)} dos trancamentos`}
            icon={AlertTriangle}
            title="Expirando"
            tooltip="Trancamentos próximos do vencimento (até 30 dias restantes)"
            value={stats.expiring}
            variant="amber"
          />
          <StatsCard
            description={`${formatPercent(stats.expired, stats.total)} dos trancamentos`}
            icon={Ban}
            title="Expirados"
            tooltip="Trancamentos com prazo já vencido"
            value={stats.expired}
            variant="red"
          />
        </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{
            onChange: setCourseFilter,
            options: courseOptions,
            value: courseFilter,
          }}
          customFilters={[
            {
              allLabel: 'Todos os semestres',
              icon: CalendarRange,
              label: 'Início do Trancamento',
              onChange: setSemestreFilter,
              options: semestreOptions,
              placeholder: 'Semestre inicial',
              value: semestreFilter,
            },
            {
              allLabel: 'Todas as situações',
              icon: ListFilter,
              label: 'Situação',
              onChange: setStatusFilter,
              options: opcoesCascata.status.map((opt) => ({
                label: STATUS_LABELS[opt.value as keyof typeof STATUS_LABELS] ?? opt.value,
                value: opt.value,
              })),
              placeholder: 'Situação do trancamento',
              value: statusFilter,
            },
          ]}
          hasActiveFilters={
            search !== '' ||
            semestreFilter !== 'all' ||
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            statusFilter !== 'all'
          }
          nameFilter={{ onChange: setSearch, value: search }}
          onClear={() => {
            setSearch('')
            setSemestreFilter('all')
            setCourseFilter('all')
            setPeriodFilter('all')
            setStatusFilter('all')
          }}
          periodFilter={{
            onChange: setPeriodFilter,
            options: opcoesCascata.periodo,
            value: periodFilter,
          }}
        />
      </FadeIn>

      {/* Table */}
      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="trancamentos"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn delay={170}>
        <DataTable
          columns={columns}
          data={sortedData}
          emptyMessage="Nenhum trancamento encontrado."
          keyExtractor={(row) => row.rowKey}
        />
      </FadeIn>
    </div>
  )
}

/**
 * Calcula informações de trancamento usando fallback baseado em meses
 * quando o calendário acadêmico não está disponível.
 *
 * Estima 12 meses (~2 semestres) a partir da data de trancamento.
 */
function calculateFallbackInfo(
  suspensionDate: Date,
  semestreInicioLabel = 'Estimado',
  startDate?: Date,
) {
  const now = new Date()
  const start = startDate ?? suspensionDate
  const endDate = new Date(start)
  endDate.setMonth(endDate.getMonth() + FALLBACK_TRANCAMENTO_MONTHS)

  const totalDays = Math.round((endDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const elapsedDays = Math.round((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  const remainingDays = Math.max(0, totalDays - elapsedDays)

  let status: SuspensionStatus
  if (now >= endDate) {
    status = 'expired'
  } else if (remainingDays <= EXPIRING_SOON_DAYS) {
    status = 'expiring'
  } else {
    status = 'active'
  }

  return {
    elapsedDays,
    endDate,
    remainingDays,
    semestreError: null,
    semestreFim: 'Estimado',
    semestreInicio: semestreInicioLabel,
    startDate: start,
    status,
    totalDays,
    usedFallback: true,
    usedTolerance: false,
  }
}

function getSuspensionInfoFromDate(dateStr: null | string, semestres: CalendarioSemestre[]) {
  if (!dateStr) {
    return {
      elapsedDays: 0,
      endDate: new Date(),
      remainingDays: 0,
      semestreError: null,
      semestreFim: '—',
      semestreInicio: '—',
      startDate: new Date(),
      status: 'active' as SuspensionStatus,
      totalDays: 0,
      usedFallback: false,
      usedTolerance: false,
    }
  }

  const suspensionDate = new Date(toDateOnly(dateStr) + 'T12:00:00')
  const now = new Date()

  // Sort semesters by name (YYYY/N) which is naturally chronological
  const sortedSemestres = [...semestres].sort((a, b) => a.nome.localeCompare(b.nome))

  // Find the semester that contains the suspension date
  const match = findSemestreByDate(suspensionDate, sortedSemestres)

  if (!match) {
    // No calendar semester found — fallback: estimativa de 12 meses (~2 semestres)
    return calculateFallbackInfo(suspensionDate)
  }

  const { semestre: matchingSemestre, usedTolerance } = match

  const matchingIndex = sortedSemestres.indexOf(matchingSemestre)
  const nextSemestre = sortedSemestres[matchingIndex + 1]

  // Start from the beginning of the matching semester
  const startDate = new Date(toDateOnly(matchingSemestre.data_inicio) + 'T12:00:00')
  const semestreInicio = matchingSemestre.nome

  // Validate that the next semester is the immediate sequential one
  // Ex: 2026/1 → 2026/2 ✅ | 2026/2 → 2027/1 ✅ | 2026/1 → 2027/1 ❌
  const isSequential =
    nextSemestre && isSequentialSemestre(matchingSemestre.nome, nextSemestre.nome)

  if (!nextSemestre || !isSequential) {
    // No next semester registered — fallback: estimativa de 12 meses (~2 semestres)
    return calculateFallbackInfo(suspensionDate, semestreInicio, startDate)
  }

  // Trancamento covers 2 consecutive semesters
  const endDate = new Date(toDateOnly(nextSemestre.data_fim) + 'T12:00:00')
  const semestreFim = nextSemestre.nome

  const totalDays = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  const elapsedDays = Math.round((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  const remainingDays = Math.max(0, totalDays - elapsedDays)

  let status: SuspensionStatus
  if (now >= endDate) {
    status = 'expired'
  } else if (remainingDays <= EXPIRING_SOON_DAYS) {
    status = 'expiring'
  } else {
    status = 'active'
  }

  return {
    elapsedDays,
    endDate,
    remainingDays,
    semestreError: null,
    semestreFim,
    semestreInicio,
    startDate,
    status,
    totalDays,
    usedFallback: false,
    usedTolerance,
  }
}

function SuspensionProgressBar({ elapsedDays, status, totalDays }: SuspensionProgressBarProps) {
  const percentage =
    totalDays > 0 ? Math.max(0, Math.min(100, Math.round((elapsedDays / totalDays) * 100))) : 0

  const barStyles = {
    active: 'bg-emerald-500',
    expired: 'bg-red-500',
    expiring: 'bg-amber-500',
  }

  return (
    <div className="flex items-center gap-2">
      <div className="bg-muted h-1.5 w-full max-w-20 overflow-hidden rounded-full">
        <div
          className={cn('h-full rounded-full transition-all', barStyles[status])}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-muted-foreground min-w-[3ch] text-[11px] tabular-nums">
        {percentage}%
      </span>
    </div>
  )
}
