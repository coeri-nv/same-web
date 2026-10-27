'use client'

import { BarChart3, BookOpen, CalendarClock, Clock } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { ApiCursoDTO as Curso } from '@/types/api'

import { DeleteCursoDialog } from '@/components/cursos/delete-curso-dialog'
import { EditCursoDialog } from '@/components/cursos/edit-curso-dialog'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Separator } from '@/components/ui/separator'
import { StatsCard } from '@/components/ui/stats-card'
import { useApiCursos } from '@/hooks/use-api-cursos'
import { useExport } from '@/hooks/use-export'
import { deleteCursoAction, updateCursoAction } from '@/lib/actions/cursos'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { handleApiError } from '@/lib/toast-errors'
import { countUniqueCursos, formatNumber } from '@/lib/utils'

interface CursosContentProps {
  cursos: Curso[]
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
  /** Map of cursoId → number of linked student enrollments. Used to disable delete button. */
  studentCountMap?: Record<string, number>
}

export function CursosContent({
  cursos: initialCursos,
  initialError,
  studentCountMap = {},
}: CursosContentProps) {
  const {
    cursos: coursesList,
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
  } = useApiCursos({ initialCursos, initialError })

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
      return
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
      return
    }

    toast.success('Curso excluído com sucesso!')
    await refetch()
  }

  const stats = useMemo(() => {
    // Total de cursos distintos: matrizes de vínculo diferentes do mesmo curso
    // (projeto pedagógico atualizado) não são contadas em dobro.
    const total = countUniqueCursos(coursesList)

    // As médias continuam sobre todas as linhas — cada matriz é um projeto
    // pedagógico, com prazo próprio.
    const totalLinhas = coursesList.length

    const somaPrazoNormal = coursesList.reduce((acc, c) => acc + c.prazoIntegralizacaoSemestres, 0)
    const mediaPrazoNormal = totalLinhas > 0 ? (somaPrazoNormal / totalLinhas).toFixed(1) : null

    const somaPrazoLimite = coursesList.reduce(
      (acc, c) => acc + c.prazoLimiteIntegralizacaoSemestres,
      0,
    )
    const mediaPrazoLimite = totalLinhas > 0 ? (somaPrazoLimite / totalLinhas).toFixed(1) : null

    const totalMatriculas = Object.values(studentCountMap).reduce((acc, count) => acc + count, 0)

    return { mediaPrazoLimite, mediaPrazoNormal, total, totalMatriculas }
  }, [coursesList, studentCountMap])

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

  if (coursesList.length === 0 && !error) {
    return (
      <div className="space-y-6">
        <PageHeader description="Gerenciamento dos cursos cadastrados no sistema" title="Cursos" />
        <ImportEmptyState
          description="Os cursos aparecerão após a importação de um relatório de matrículas."
          icon={BookOpen}
          tab="matriculas"
          title="Nenhum curso cadastrado"
        />
      </div>
    )
  }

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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <StatsCard
            description={`${formatNumber(stats.total)} curso${stats.total !== 1 ? 's' : ''} cadastrado${stats.total !== 1 ? 's' : ''}`}
            icon={BookOpen}
            title="Total de Cursos"
            tooltip="Quantidade de cursos distintos — matrizes de vínculo diferentes do mesmo curso contam apenas uma vez"
            value={stats.total}
            variant="blue"
          />
          <StatsCard
            description={
              stats.mediaPrazoNormal
                ? `Prazo normal médio de ${stats.mediaPrazoNormal} semestres`
                : '—'
            }
            icon={Clock}
            title="Média Prazo Normal"
            tooltip="Média do prazo normal de integralização entre todos os cursos"
            value={stats.mediaPrazoNormal ? `${stats.mediaPrazoNormal} sem.` : '—'}
            variant="violet"
          />
          <StatsCard
            description={
              stats.mediaPrazoLimite
                ? `Prazo limite médio de ${stats.mediaPrazoLimite} semestres`
                : '—'
            }
            icon={CalendarClock}
            title="Média Prazo Limite"
            tooltip="Média do prazo máximo de integralização entre todos os cursos"
            value={stats.mediaPrazoLimite ? `${stats.mediaPrazoLimite} sem.` : '—'}
            variant="amber"
          />
          <StatsCard
            description={`${formatNumber(stats.totalMatriculas)} matrícula${stats.totalMatriculas !== 1 ? 's' : ''} vinculada${stats.totalMatriculas !== 1 ? 's' : ''}`}
            icon={BarChart3}
            title="Total de Matrículas"
            tooltip="Quantidade total de matrículas vinculadas aos cursos"
            value={stats.totalMatriculas}
            variant="emerald"
          />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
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
          emptyMessage="Nenhum resultado para os filtros aplicados."
          keyExtractor={(row) => row.id}
        />
      </FadeIn>
    </div>
  )
}
