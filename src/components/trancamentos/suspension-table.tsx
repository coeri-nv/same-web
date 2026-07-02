'use client'

import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  ListFilter,
} from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Student, StudentEnrollment } from '@/types'

import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { StatsCardCompact } from '@/components/ui/stats-card'
import { dynamicRoutes } from '@/config/routes'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cn } from '@/lib/utils'

const SUSPENSION_MONTHS = 12
const EXPIRING_SOON_DAYS = 30

interface SuspensionProgressBarProps {
  elapsedDays: number
  status: SuspensionStatus
  totalDays: number
}

type SuspensionStatus = 'active' | 'expired' | 'expiring'

interface SuspensionTableProps {
  students: Student[]
}

/**
 * Each row in the suspension listing represents a single enrollment (vínculo)
 * where the situation is 'Trancado'. A student with multiple trancado
 * vínculos will appear multiple times in the list.
 */
interface SuspensionVinculoRow {
  elapsedDays: number
  endDate: Date
  remainingDays: number
  /** Unique key for this row (studentId + vinculoId) */
  rowKey: string
  startDate: Date
  status: SuspensionStatus
  student: Student
  totalDays: number
  vinculo: StudentEnrollment
}

export function SuspensionTable({ students }: SuspensionTableProps) {
  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [statusFilter, setStatusFilter] = useQueryState('status', parseAsString.withDefault('all'))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))

  /** Flatten students into one row per trancado vínculo */
  const suspensionData = useMemo(() => {
    const rows: SuspensionVinculoRow[] = []

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []

      if (vinculos.length === 0) {
        // Student has no vínculos — use deprecated fields if situation is Trancado
        if (student.situacao !== 'Trancado') continue

        const info = getSuspensionInfoFromDate(student.ultima_modificacao_status)
        rows.push({
          ...info,
          rowKey: `${student.id}-fallback`,
          student,
          vinculo: {
            atividade_complementar: student.atividade_complementar,
            coordenacao: student.coordenacao,
            curso: student.curso,
            cursoId: student.cursoId,
            data_de_ingresso: student.data_de_ingresso,
            data_provavel_conclusao: student.data_provavel_conclusao,
            estagio: student.estagio,
            id: `${student.id}-fallback`,
            integralizacao_porcentagem_disciplinas: student.integralizacao_porcentagem_disciplinas,
            matriz_de_vinculo: student.matriz_de_vinculo,
            periodo_entrada: student.periodo_entrada,
            polo: student.polo,
            situacao: student.situacao,
            tcc: student.tcc,
            ultima_modificacao_status: student.ultima_modificacao_status,
          },
        })
        continue
      }

      for (const vinculo of vinculos) {
        // Only show vínculos with Trancado status
        if (vinculo.situacao !== 'Trancado') continue

        const info = getSuspensionInfoFromDate(vinculo.ultima_modificacao_status)
        rows.push({
          ...info,
          rowKey: `${student.id}-${vinculo.id}`,
          student,
          vinculo,
        })
      }
    }

    return rows
  }, [students])

  const filteredData = useMemo(() => {
    return suspensionData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (statusFilter !== 'all' && info.status !== statusFilter) return false
      if (courseFilter !== 'all' && info.vinculo.curso !== courseFilter) return false
      if (periodFilter !== 'all' && info.vinculo.periodo_entrada !== periodFilter) return false
      return true
    })
  }, [suspensionData, search, statusFilter, courseFilter, periodFilter])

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
      accessorKey: 'student.nome_estudante',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.student.nome_estudante}</p>
          <p className="text-muted-foreground text-[10px]">{row.student.matricula}</p>
        </div>
      ),
      exportAccessor: (row) => `${row.student.nome_estudante} (${row.student.matricula})`,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome_estudante,
    },
    {
      accessorKey: 'vinculo.curso',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">{row.vinculo.curso}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-50 truncate',
      exportAccessor: (row) => row.vinculo.curso,
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.vinculo.curso,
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
    },
    {
      accessorKey: 'startDate',
      cell: (row) => formatDate(row.startDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.startDate),
      header: 'Início',
    },
    {
      accessorKey: 'endDate',
      cell: (row) => formatDate(row.endDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.endDate),
      header: 'Término',
    },
    {
      accessorKey: 'remainingDays',
      cell: (row) => (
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
      ),
      exportAccessor: (row) => {
        if (row.status === 'expired') {
          return `Expirado ${formatDays(row.elapsedDays - row.totalDays)}`
        }
        return formatDays(row.remainingDays)
      },
      header: 'Tempo Restante',
      sortable: true,
    },
    {
      accessorKey: 'progress',
      cell: (row) => (
        <SuspensionProgressBar
          elapsedDays={row.elapsedDays}
          status={row.status}
          totalDays={row.totalDays}
        />
      ),
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => {
        return Math.min(100, Math.round((row.elapsedDays / row.totalDays) * 100))
      },
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Tempo decorrido',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <Button asChild className="size-8" size="icon" variant="ghost">
          <Link href={dynamicRoutes.estudante(row.student.id)}>
            <Eye className="size-3.5" />
            <span className="sr-only">Visualizar</span>
          </Link>
        </Button>
      ),
      className: 'w-15',
      header: 'Ação',
      headerClassName: 'w-15',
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
          <StatsCardCompact icon={Clock} title="Total" value={stats.total} />
          <StatsCardCompact
            icon={CheckCircle2}
            title="Ativos"
            value={stats.active}
            variant="emerald"
          />
          <StatsCardCompact
            icon={AlertTriangle}
            title="Expirando"
            value={stats.expiring}
            variant="amber"
          />
          <StatsCardCompact icon={Ban} title="Expirados" value={stats.expired} variant="red" />
        </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{ onChange: setCourseFilter, value: courseFilter }}
          customFilters={[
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
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            statusFilter !== 'all'
          }
          nameFilter={{ onChange: setSearch, value: search }}
          onClear={() => {
            setSearch('')
            setCourseFilter('all')
            setPeriodFilter('all')
            setStatusFilter('all')
          }}
          periodFilter={{ onChange: setPeriodFilter, value: periodFilter }}
        />
      </FadeIn>

      {/* Table */}
      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton fileName="trancamentos" loading={exportLoading} onExport={handleExport} />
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

function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDays(days: number): string {
  if (days <= 0) return '0 dias'
  if (days === 1) return '1 dia'
  if (days < 30) return `${days} dias`
  const months = Math.floor(days / 30)
  const remainingDays = days % 30
  if (months === 1 && remainingDays === 0) return '1 mês'
  if (remainingDays === 0) return `${months} meses`
  if (months === 1) return `1 mês e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
  return `${months} meses e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
}

function getSuspensionInfoFromDate(dateStr: string) {
  const startDate = new Date(dateStr)
  const endDate = new Date(startDate)
  endDate.setMonth(endDate.getMonth() + SUSPENSION_MONTHS)

  const now = new Date()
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
    startDate,
    status,
    totalDays,
  }
}

function SuspensionProgressBar({ elapsedDays, status, totalDays }: SuspensionProgressBarProps) {
  const percentage = Math.min(100, Math.round((elapsedDays / totalDays) * 100))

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
