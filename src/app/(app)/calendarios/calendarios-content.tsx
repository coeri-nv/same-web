'use client'

import { CalendarRange } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { Column } from '@/components/ui/data-table'

import { EditSemestreDialog } from '@/components/calendarios/edit-semestre-dialog'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCardCompact } from '@/components/ui/stats-card'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { semestres as initialSemestres } from '@/lib/mocks/calendars'
import { cn } from '@/lib/utils'

interface CalendarioSemestre {
  data_fim: string
  data_inicio: string
  id: string
  nome: string
}

export function CalendariosContent() {
  const [semestres, setSemestres] = useState<CalendarioSemestre[]>(initialSemestres)

  function handleSave(data: CalendarioSemestre) {
    setSemestres((prev) => {
      const index = prev.findIndex((s) => s.id === data.id)
      if (index >= 0) {
        const updated = [...prev]
        updated[index] = data
        return updated
      }
      return [...prev, data]
    })
  }

  function handleDelete(id: string) {
    setSemestres((prev) => prev.filter((s) => s.id !== id))
  }

  const sortedSemestres = [...semestres].sort((a, b) => b.nome.localeCompare(a.nome))

  const total = semestres.length
  const activeCount = semestres.filter((s) => getSemestreStatus(s) === 'active').length
  const upcomingCount = semestres.filter((s) => getSemestreStatus(s) === 'upcoming').length
  const pastCount = semestres.filter((s) => getSemestreStatus(s) === 'past').length

  const columns: Column<CalendarioSemestre>[] = [
    {
      accessorKey: 'nome',
      cell: (row) => <span className="text-xs font-semibold">{row.nome}</span>,
      header: 'Semestre',
      sortable: true,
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
      header: 'Status',
    },
    {
      accessorKey: 'data_inicio',
      cell: (row) => formatDate(row.data_inicio),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.data_inicio,
      exportType: 'date',
      header: 'Data de Início',
    },
    {
      accessorKey: 'data_fim',
      cell: (row) => formatDate(row.data_fim),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.data_fim,
      exportType: 'date',
      header: 'Data de Término',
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
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <EditSemestreDialog onDelete={handleDelete} onSave={handleSave} semestre={row} />
      ),
      className: 'w-24',
      header: 'Ações',
      headerClassName: 'w-24',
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

      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCardCompact icon={CalendarRange} title="Total" value={total} />
          <StatsCardCompact
            icon={CalendarRange}
            title="Em Andamento"
            value={activeCount}
            variant="emerald"
          />
          <StatsCardCompact
            icon={CalendarRange}
            title="Futuros"
            value={upcomingCount}
            variant="blue"
          />
          <StatsCardCompact
            icon={CalendarRange}
            title="Encerrados"
            value={pastCount}
            variant="default"
          />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="flex items-center justify-end">
          <ExportButton fileName="calendarios" loading={exportLoading} onExport={handleExport} />
        </div>
      </FadeIn>

      <FadeIn delay={120}>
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
