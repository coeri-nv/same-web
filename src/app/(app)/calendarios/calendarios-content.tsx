'use client'

import { CalendarRange, ListFilter } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { CalendarioSemestre } from '@/types'

import { DeleteSemestreDialog } from '@/components/calendarios/delete-semestre-dialog'
import { EditSemestreDialog } from '@/components/calendarios/edit-semestre-dialog'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { Separator } from '@/components/ui/separator'
import { StatsCard } from '@/components/ui/stats-card'
import { useApiCalendarios } from '@/hooks/use-api-calendarios'
import { useExport } from '@/hooks/use-export'
import {
  createCalendarioAction,
  deleteCalendarioAction,
  updateCalendarioAction,
} from '@/lib/actions/calendarios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { showApiErrorToast } from '@/lib/toast-errors'
import { cn, formatNumber, formatPercent } from '@/lib/utils'

interface CalendariosContentProps {
  initialCalendarios: CalendarioSemestre[]
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
}

export function CalendariosContent({ initialCalendarios, initialError }: CalendariosContentProps) {
  const {
    calendarios,
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
  } = useApiCalendarios({ initialCalendarios, initialError })

  const [nameFilter, setNameFilter] = useQueryState('nome', parseAsString.withDefault(''))
  const [statusFilter, setStatusFilter] = useQueryState('status', parseAsString.withDefault('all'))

  async function handleSave(data: CalendarioSemestre) {
    const isNew = !calendarios.find((s) => s.id === data.id)
    const result = isNew
      ? await createCalendarioAction({
          data_fim: data.data_fim,
          data_inicio: data.data_inicio,
          nome: data.nome,
        })
      : await updateCalendarioAction(data.id, data)

    if (!result.success) {
      showApiErrorToast(result.error, { fallbackMessage: 'Erro ao salvar semestre' })
      return
    }

    await refetch()
  }

  async function handleDelete(id: string) {
    const result = await deleteCalendarioAction(id)

    if (!result.success) {
      showApiErrorToast(result.error, { fallbackMessage: 'Erro ao excluir semestre' })
      return
    }

    await refetch()
  }

  const sortedSemestres = useMemo(() => {
    return [...calendarios]
      .filter((s) => {
        if (nameFilter && !s.nome.toLowerCase().includes(nameFilter.toLowerCase())) return false
        if (statusFilter !== 'all' && getSemestreStatus(s) !== statusFilter) return false
        return true
      })
      .sort((a, b) => b.nome.localeCompare(a.nome))
  }, [calendarios, nameFilter, statusFilter])

  const total = sortedSemestres.length
  const activeCount = sortedSemestres.filter((s) => getSemestreStatus(s) === 'active').length
  const upcomingCount = sortedSemestres.filter((s) => getSemestreStatus(s) === 'upcoming').length
  const pastCount = sortedSemestres.filter((s) => getSemestreStatus(s) === 'past').length

  const columns: Column<CalendarioSemestre>[] = [
    {
      accessorKey: 'nome',
      cell: (row) => <span className="text-xs font-semibold">{row.nome}</span>,
      header: 'Semestre',
      sortable: true,
      tooltip: 'Nome do semestre letivo',
    },
    {
      accessorKey: 'status',
      cell: (row) => {
        const status = getSemestreStatus(row)
        return (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
              status === 'active' &&
                'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
              status === 'upcoming' &&
                'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
              status === 'past' && 'bg-muted text-muted-foreground',
            )}
          >
            <span
              className={cn(
                'inline-block h-1.5 w-1.5 rounded-full',
                status === 'active' && 'bg-emerald-500',
                status === 'upcoming' && 'bg-blue-500',
                status === 'past' && 'bg-muted-foreground/40',
              )}
            />
            {status === 'active' ? 'Em andamento' : status === 'upcoming' ? 'Futuro' : 'Encerrado'}
          </span>
        )
      },
      exportAccessor: (row) => {
        const status = getSemestreStatus(row)
        return status === 'active' ? 'Em andamento' : status === 'upcoming' ? 'Futuro' : 'Encerrado'
      },
      header: 'Fase',
      tooltip: 'Fase atual do semestre (Em andamento, Futuro ou Encerrado)',
    },
    {
      accessorKey: 'data_inicio',
      cell: (row) => formatDate(row.data_inicio),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.data_inicio,
      exportType: 'date',
      header: 'Data de Início',
      tooltip: 'Data de início do semestre letivo',
    },
    {
      accessorKey: 'data_fim',
      cell: (row) => formatDate(row.data_fim),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.data_fim,
      exportType: 'date',
      header: 'Data de Término',
      tooltip: 'Data de término do semestre letivo',
    },
    {
      accessorKey: 'duracao',
      cell: (row) => {
        const inicio = new Date(row.data_inicio + 'T12:00:00')
        const fim = new Date(row.data_fim + 'T12:00:00')
        const duracaoDias = Math.round((fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24))
        return `${duracaoDias} dias`
      },
      className: 'hidden md:table-cell text-muted-foreground',
      exportAccessor: (row) => {
        const inicio = new Date(row.data_inicio + 'T12:00:00')
        const fim = new Date(row.data_fim + 'T12:00:00')
        const duracaoDias = Math.round((fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24))
        return `${duracaoDias} dias`
      },
      header: 'Duração',
      tooltip: 'Duração total do semestre em dias',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <EditSemestreDialog onSave={handleSave} semestre={row} />
          <Separator className="h-4" orientation="vertical" />
          <DeleteSemestreDialog onConfirm={handleDelete} semestre={row} />
        </div>
      ),
      className: 'w-26',
      header: 'Ações',
      headerClassName: 'w-26',
      tooltip: 'Editar dados do semestre ou excluí-lo do calendário',
    },
  ]

  const exportColumns = useMemo(
    () => columnsToExportColumns(columns),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const { handleExport, loading: exportLoading } = useExport({
    columns: exportColumns,
    data: sortedSemestres,
    reportKey: 'calendarios',
    title: 'Calendários',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        description="Gerenciamento dos semestres letivos do calendário acadêmico"
        title="Calendários"
      >
        <EditSemestreDialog onSave={handleSave} />
      </PageHeader>

      {/* Error banner */}
      {error && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      {/* Stats cards */}
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description={`${formatNumber(total)} semestre${total !== 1 ? 's' : ''} no calendário`}
            icon={CalendarRange}
            title="Total"
            tooltip="Total de semestres no calendário acadêmico"
            value={total}
          />
          <StatsCard
            description={`${formatPercent(activeCount, total)} dos semestres`}
            icon={CalendarRange}
            title="Em Andamento"
            tooltip="Semestres em andamento atualmente"
            value={activeCount}
            variant="emerald"
          />
          <StatsCard
            description={`${formatPercent(upcomingCount, total)} dos semestres`}
            icon={CalendarRange}
            title="Futuros"
            tooltip="Semestres futuros ainda não iniciados"
            value={upcomingCount}
            variant="blue"
          />
          <StatsCard
            description={`${formatPercent(pastCount, total)} dos semestres`}
            icon={CalendarRange}
            title="Encerrados"
            tooltip="Semestres já encerrados"
            value={pastCount}
            variant="default"
          />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          customFilters={[
            {
              icon: ListFilter,
              label: 'Fase',
              onChange: setStatusFilter,
              options: [
                { label: 'Todas as fases', value: 'all' },
                { label: 'Em andamento', value: 'active' },
                { label: 'Futuro', value: 'upcoming' },
                { label: 'Encerrado', value: 'past' },
              ],
              placeholder: 'Fase',
              value: statusFilter,
            },
          ]}
          hasActiveFilters={nameFilter !== '' || statusFilter !== 'all'}
          nameFilter={{ onChange: setNameFilter, value: nameFilter }}
          onClear={() => {
            setNameFilter('')
            setStatusFilter('all')
          }}
        />
      </FadeIn>

      <FadeIn delay={120}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="calendarios"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={refetch}
            refreshing={refetching}
          />
        </div>
      </FadeIn>

      <FadeIn delay={140}>
        <DataTable
          columns={columns}
          data={sortedSemestres}
          emptyMessage={'Nenhum semestre cadastrado. Clique em "+ Novo Semestre" para adicionar.'}
          keyExtractor={(row) => row.id}
        />
      </FadeIn>
    </div>
  )
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function getSemestreStatus(semestre: CalendarioSemestre): 'active' | 'past' | 'upcoming' {
  const now = new Date()
  const inicio = new Date(semestre.data_inicio + 'T12:00:00')
  const fim = new Date(semestre.data_fim + 'T12:00:00')

  if (now >= inicio && now <= fim) return 'active'
  if (now < inicio) return 'upcoming'
  return 'past'
}
