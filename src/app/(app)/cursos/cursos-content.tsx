'use client'

import { BookOpen } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import type { Column } from '@/components/ui/data-table'
import type { Curso } from '@/types'

import { DeleteCursoDialog } from '@/components/cursos/delete-curso-dialog'
import { EditCursoDialog } from '@/components/cursos/edit-curso-dialog'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { Separator } from '@/components/ui/separator'
import { StatsCard } from '@/components/ui/stats-card'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cursos } from '@/lib/mocks/courses'
import { students } from '@/lib/mocks/students'

export function CursosContent() {
  const [coursesList, setCoursesList] = useState<Curso[]>(cursos)
  const [nameFilter, setNameFilter] = useQueryState('nome', parseAsString.withDefault(''))

  // Compute how many students are linked to each course
  const linkedStudentCountMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []
      if (vinculos.length === 0) {
        map.set(student.cursoId, (map.get(student.cursoId) ?? 0) + 1)
      }
      for (const v of vinculos) {
        map.set(v.cursoId, (map.get(v.cursoId) ?? 0) + 1)
      }
    }
    return map
  }, [])

  function handleSave(id: string, data: Partial<Curso>) {
    setCoursesList((prev) => prev.map((curso) => (curso.id === id ? { ...curso, ...data } : curso)))
    // Toast is fired by EditCursoDialog itself
  }

  function handleDelete(id: string) {
    setCoursesList((prev) => prev.filter((curso) => curso.id !== id))
    toast.success('Curso excluído com sucesso!')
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
    },
    {
      accessorKey: 'codigo_matriz',
      cell: (row) => (
        <span className="font-mono text-xs font-medium tabular-nums">{row.codigo_matriz}</span>
      ),
      className: 'hidden sm:table-cell',
      exportType: 'string',
      header: 'Cód. Matriz',
      sortable: true,
    },
    {
      accessorKey: 'duracao_meses',
      cell: (row) => `${Math.round(row.duracao_meses / 6)} semestres`,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => `${Math.round(row.duracao_meses / 6)} semestres`,
      header: 'Prazo Normal',
    },
    {
      accessorKey: 'limite_maximo_meses',
      cell: (row) => `${Math.round(row.limite_maximo_meses / 6)} semestres`,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => `${Math.round(row.limite_maximo_meses / 6)} semestres`,
      header: 'Prazo Limite',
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
            studentCount={linkedStudentCountMap.get(row.id) ?? 0}
          />
        </div>
      ),
      className: 'w-26',
      header: 'Ações',
      headerClassName: 'w-26',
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

      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <StatsCard
            description="cursos cadastrados"
            icon={BookOpen}
            title="Total de Cursos"
            tooltip="Quantidade total de cursos cadastrados no sistema"
            value={filteredCourses.length}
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
          <ExportButton fileName="cursos" loading={exportLoading} onExport={handleExport} />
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
