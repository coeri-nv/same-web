'use client'

import { BookOpen } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'

import type { Column } from '@/components/ui/data-table'
import type { ApiCursoDTO as Curso } from '@/types/api'

import { DeleteCursoDialog } from '@/components/cursos/delete-curso-dialog'
import { EditCursoDialog } from '@/components/cursos/edit-curso-dialog'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { Separator } from '@/components/ui/separator'
import { StatsCard } from '@/components/ui/stats-card'
import { useApiCursos } from '@/hooks/use-api-cursos'
import { useExport } from '@/hooks/use-export'
import { deleteCursoAction, updateCursoAction } from '@/lib/actions/cursos'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { handleApiError } from '@/lib/toast-errors'
import { formatNumber } from '@/lib/utils'

interface CursosContentProps {
  cursos: Curso[]
  fetchError?: boolean
  /** Map of cursoId → number of linked student enrollments. Used to disable delete button. */
  studentCountMap?: Record<string, number>
}

export function CursosContent({
  cursos: initialCursos,
  fetchError,
  studentCountMap = {},
}: CursosContentProps) {
  const {
    cursos: coursesList,
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
  } = useApiCursos({ initialCursos, initialError: fetchError })

  // Demo: use handleApiError for validation errors (toast) and ErrorBanner for other errors
  // This avoids double notifications — each error type gets exactly one notification
  useEffect(() => {
    if (errorDetails?.code === 'VALIDATION_ERROR') {
      handleApiError(errorDetails, {
        action: {
          label: 'Tentar novamente',
          onClick: () => refetch(),
        },
        fallbackMessage: 'Erro de validação nos dados.',
      })
    }
  }, [errorDetails, refetch])

  const [nameFilter, setNameFilter] = useQueryState('nome', parseAsString.withDefault(''))

  async function handleSave(id: string, data: Partial<Curso>) {
    const result = await updateCursoAction(id, data)

    if (!result.success) {
      handleApiError(
        result.error
          ? { ...result.error, message: `Erro ao atualizar curso: ${result.error.message}` }
          : result.error,
        { fallbackMessage: 'Erro ao atualizar curso' },
      )
      throw new Error('Falha ao atualizar curso')
    }

    toast.success('Curso atualizado com sucesso!')
    await refetch()
  }

  async function handleDelete(id: string) {
    const result = await deleteCursoAction(id)

    if (!result.success) {
      handleApiError(
        result.error
          ? { ...result.error, message: `Erro ao excluir curso: ${result.error.message}` }
          : result.error,
        { fallbackMessage: 'Erro ao excluir curso' },
      )
      throw new Error('Falha ao excluir curso')
    }

    toast.success('Curso excluído com sucesso!')
    await refetch()
  }

  const filteredCourses = useMemo(() => {
    if (!nameFilter) return coursesList
    return coursesList.filter((c) => c.nome.toLowerCase().includes(nameFilter.toLowerCase()))
  }, [coursesList, nameFilter])

  const columns: Column<Curso>[] = [
    {
      accessorKey: 'nome',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <BookOpen className="text-muted-foreground hidden size-3.5 shrink-0 sm:block" />
          <span className="text-xs font-medium">{row.nome}</span>
        </div>
      ),
      header: 'Nome do Curso',
      sortable: true,
      tooltip: 'Nome completo do curso',
    },
    {
      accessorKey: 'matrizVinculo',
      cell: (row) => (
        <span className="font-mono text-xs font-medium tabular-nums">{row.matrizVinculo}</span>
      ),
      className: 'hidden sm:table-cell',
      exportType: 'string',
      header: 'Cód. Matriz',
      sortable: true,
      tooltip: 'Código identificador da matriz curricular',
    },
    {
      accessorKey: 'prazoIntegralizacaoSemestres',
      cell: (row) => `${formatNumber(row.prazoIntegralizacaoSemestres)} semestres`,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => `${row.prazoIntegralizacaoSemestres} semestres`,
      header: 'Prazo Normal',
      tooltip: 'Prazo normal de integralização do curso em semestres',
    },
    {
      accessorKey: 'prazoLimiteIntegralizacaoSemestres',
      cell: (row) => `${formatNumber(row.prazoLimiteIntegralizacaoSemestres)} semestres`,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => `${row.prazoLimiteIntegralizacaoSemestres} semestres`,
      header: 'Prazo Limite',
      tooltip: 'Prazo máximo de integralização do curso em semestres',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <EditCursoDialog curso={row} onSave={handleSave} />
          <Separator className="h-4" orientation="vertical" />
          <DeleteCursoDialog
            curso={row}
            onConfirm={handleDelete}
            studentCount={studentCountMap[row.id] ?? 0}
          />
        </div>
      ),
      className: 'w-26',
      header: 'Ações',
      headerClassName: 'w-26',
      tooltip: 'Editar dados do curso ou excluí-lo do sistema',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredCourses,
    reportKey: 'cursos',
    title: 'Cursos',
  })

  return (
    <div className="space-y-6">
      <PageHeader description="Gerenciamento dos cursos cadastrados no sistema" title="Cursos" />

      {error && errorDetails?.code !== 'VALIDATION_ERROR' && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <StatsCard
            description={`${formatNumber(coursesList.length)} curso${coursesList.length !== 1 ? 's' : ''} cadastrado${coursesList.length !== 1 ? 's' : ''}`}
            icon={BookOpen}
            title="Total de Cursos"
            tooltip="Quantidade total de cursos cadastrados no sistema"
            value={coursesList.length}
          />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          className="max-w-full xl:max-w-full"
          hasActiveFilters={nameFilter !== ''}
          nameFilter={{ onChange: setNameFilter, value: nameFilter }}
          onClear={() => setNameFilter('')}
        />
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="cursos"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={refetch}
            refreshing={refetching}
          />
        </div>
      </FadeIn>

      <FadeIn delay={170}>
        <DataTable
          columns={columns}
          data={filteredCourses}
          emptyMessage="Nenhum curso cadastrado."
          keyExtractor={(row) => row.id}
        />
      </FadeIn>
    </div>
  )
}
