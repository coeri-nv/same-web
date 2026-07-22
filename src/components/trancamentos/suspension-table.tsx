'use client'

import {
  AlertTriangle,
  Ban,
  Calendar,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Clock,
  Eye,
  HelpCircle,
  ListFilter,
} from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { CalendarioSemestre } from '@/types'
import type { ApiEstudanteDTO as Student, ApiMatriculaDTO as StudentEnrollment } from '@/types/api'

import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { StatsCardCompact } from '@/components/ui/stats-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cn, flattenStudentVinculos } from '@/lib/utils'

const EXPIRING_SOON_DAYS = 30
const SEMESTRE_TOLERANCE_MS = 2 * 30 * 24 * 60 * 60 * 1000 // ~2 meses de tolerância para gaps entre semestres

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

  // Derive period and course options dynamically from all students
  const periodOptions = useMemo(() => {
    const periodSet = new Set<string>()
    for (const row of flattenStudentVinculos(students)) {
      periodSet.add(row.vinculo.periodoEntrada)
    }
    return [...periodSet].sort((a, b) => b.localeCompare(a)).map((p) => ({ label: p, value: p }))
  }, [students])

  const courseOptions = useMemo(() => {
    const courseSet = new Set<string>()
    for (const row of flattenStudentVinculos(students)) {
      courseSet.add(row.vinculo.curso.nome)
    }
    return [...courseSet]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((c) => ({ label: c, value: c }))
  }, [students])

  // Unique semester names for the filter dropdown, sorted reverse chronologically
  const semestreOptions = useMemo(() => {
    const nomes = [...new Set(suspensionData.map((s) => s.semestreInicio))]
    return nomes.filter((n) => n !== '—').sort((a, b) => b.localeCompare(a))
  }, [suspensionData])

  const filteredData = useMemo(() => {
    return suspensionData.filter((info) => {
      if (search && !info.student.nome.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (semestreFilter !== 'all' && info.semestreInicio !== semestreFilter) return false
      if (statusFilter !== 'all' && info.status !== statusFilter) return false
      if (courseFilter !== 'all' && info.vinculo.curso.nome !== courseFilter) return false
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
        const labels = { active: 'Ativo', expired: 'Expirado', expiring: 'Expirando' }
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
      exportAccessor: (row) => {
        const labels = { active: 'Ativo', expired: 'Expirado', expiring: 'Expirando' }
        return labels[row.status]
      },
      header: 'Status',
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
      exportAccessor: (row) =>
        row.vinculo.ultimaModificacaoStatus
          ? formatDate(new Date(toDateOnly(row.vinculo.ultimaModificacaoStatus) + 'T12:00:00'))
          : '',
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
      accessorKey: 'progress',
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
    data: sortedData,
    reportKey: 'trancamentos',
    title: 'Trancamentos',
  })

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCardCompact
            icon={Clock}
            title="Total"
            tooltip="Total de trancamentos ativos no período"
            value={stats.total}
          />
          <StatsCardCompact
            icon={CheckCircle2}
            title="Ativos"
            tooltip="Trancamentos dentro do prazo regular"
            value={stats.active}
            variant="emerald"
          />
          <StatsCardCompact
            icon={AlertTriangle}
            title="Expirando"
            tooltip="Trancamentos próximos do vencimento (até 30 dias restantes)"
            value={stats.expiring}
            variant="amber"
          />
          <StatsCardCompact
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
              icon: CalendarRange,
              label: 'Início do Trancamento',
              onChange: setSemestreFilter,
              options: [
                { label: 'Todos os semestres', value: 'all' },
                ...semestreOptions.map((s) => ({ label: s, value: s })),
              ],
              placeholder: 'Semestre inicial',
              value: semestreFilter,
            },
            {
              icon: ListFilter,
              label: 'Status',
              onChange: setStatusFilter,
              options: [
                { label: 'Todos os status', value: 'all' },
                { label: 'Ativo', value: 'active' },
                { label: 'Expirando', value: 'expiring' },
                { label: 'Expirado', value: 'expired' },
              ],
              placeholder: 'Status do trancamento',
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
            options: periodOptions,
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
 * Find the semester associated with a given date.
 *
 * 1. First, tries to find a semester whose date range (dataInicio → dataFim)
 *    **exactly contains** the date — this is the ideal match.
 * 2. If the date falls in a gap between semesters (e.g. school holidays),
 *    looks for the nearest semester whose start date is within ~2 meses
 *    antes da data (tolerância para gaps de férias escolares).
 *
 * Skips semesters with anomalous durations (< 30 days).
 */
function findSemestreByDate(
  date: Date,
  semestres: CalendarioSemestre[],
): CalendarioSemestre | undefined {
  // 1. Exact range match: date falls within a semester's period
  for (const s of semestres) {
    if (!isValidSemestre(s)) continue
    const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
    const fim = new Date(toDateOnly(s.data_fim) + 'T12:00:00')
    if (date >= inicio && date <= fim) {
      return s
    }
  }

  // 2. No exact match — date is in a gap between semesters.
  //    Find the nearest semester (forward or backward) within ~2 months.
  let bestMatch: CalendarioSemestre | undefined
  let bestDiff = Infinity

  for (const s of semestres) {
    if (!isValidSemestre(s)) continue
    const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
    const diff = Math.abs(date.getTime() - inicio.getTime())
    if (diff <= SEMESTRE_TOLERANCE_MS && diff < bestDiff) {
      bestMatch = s
      bestDiff = diff
    }
  }

  return bestMatch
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
    }
  }

  const suspensionDate = new Date(toDateOnly(dateStr) + 'T12:00:00')
  const now = new Date()

  // Sort semesters by name (YYYY/N) which is naturally chronological
  const sortedSemestres = [...semestres].sort((a, b) => a.nome.localeCompare(b.nome))

  // Find the semester that contains the suspension date
  const matchingSemestre = findSemestreByDate(suspensionDate, sortedSemestres)

  if (!matchingSemestre) {
    // No calendar semester found — return fallback without calculation
    const hasNoCalendars = semestres.length === 0
    return {
      elapsedDays: 0,
      endDate: suspensionDate,
      remainingDays: 0,
      semestreError: hasNoCalendars
        ? 'Nenhum semestre cadastrado no calendário'
        : 'Semestre de início não cadastrado',
      semestreFim: '—',
      semestreInicio: '—',
      startDate: suspensionDate,
      status: 'active' as SuspensionStatus,
      totalDays: 0,
    }
  }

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
    // No next semester registered — cannot calculate suspension end
    return {
      elapsedDays: 0,
      endDate: suspensionDate,
      remainingDays: 0,
      semestreError: 'Semestre de fim não cadastrado',
      semestreFim: '—',
      semestreInicio,
      startDate,
      status: 'active' as SuspensionStatus,
      totalDays: 0,
    }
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
  }
}

/** Check if `next` is the immediate sequential semester after `current`. */
function isSequentialSemestre(current: string, next: string): boolean {
  // Formato esperado: YYYY/P (ex: 2026/1, 2026/2)
  const [yearStr, periodStr] = current.split('/')
  const year = Number.parseInt(yearStr, 10)
  const period = Number.parseInt(periodStr, 10)

  if (period === 1) {
    // YYYY/1 → YYYY/2
    return next === `${year}/2`
  }

  if (period === 2) {
    // YYYY/2 → (YYYY+1)/1
    return next === `${year + 1}/1`
  }

  return false
}

/** Check if a semester has a plausible duration (>= 30 days) */
function isValidSemestre(s: CalendarioSemestre): boolean {
  const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
  const fim = new Date(toDateOnly(s.data_fim) + 'T12:00:00')
  const duration = (fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
  return duration >= 30
}

function SuspensionProgressBar({ elapsedDays, status, totalDays }: SuspensionProgressBarProps) {
  const percentage = Math.max(0, Math.min(100, Math.round((elapsedDays / totalDays) * 100)))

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

/** Normalize a date string to YYYY-MM-DD (strip any time component) */
function toDateOnly(dateStr: string): string {
  return dateStr.split('T')[0]
}
