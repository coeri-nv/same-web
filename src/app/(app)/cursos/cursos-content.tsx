'use client'

import { BookOpen, GraduationCap, MapPin, University } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo, useState } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Curso } from '@/types'

import { EditCursoDialog } from '@/components/cursos/edit-curso-dialog'
import { Badge } from '@/components/ui/badge'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cursos } from '@/lib/mocks/courses'

export function CursosContent() {
  const [coursesList, setCoursesList] = useState<Curso[]>(cursos)
  const [nameFilter, setNameFilter] = useQueryState('nome', parseAsString.withDefault(''))

  function handleSave(id: string, data: Partial<Curso>) {
    setCoursesList((prev) => prev.map((curso) => (curso.id === id ? { ...curso, ...data } : curso)))
  }

  const filteredCourses = useMemo(() => {
    if (!nameFilter) return coursesList
    return coursesList.filter((c) => c.nome.toLowerCase().includes(nameFilter.toLowerCase()))
  }, [coursesList, nameFilter])

  // No curso filter needed for cursos page since it IS the cursos page
  // But we keep name filter and add campus/polo specific filters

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
      accessorKey: 'campus',
      cell: (row) => (
        <Badge
          className="bg-muted text-muted-foreground hover:bg-muted border-0 font-normal"
          variant="secondary"
        >
          {row.campus}
        </Badge>
      ),
      className: 'hidden md:table-cell',
      header: 'Campus',
    },
    {
      accessorKey: 'polo',
      className: 'hidden sm:table-cell',
      header: 'Polo',
      sortable: true,
    },
    {
      accessorKey: 'coordenacao',
      className: 'hidden lg:table-cell text-muted-foreground max-w-40 truncate',
      header: 'Coordenação',
    },
    {
      accessorKey: 'duracao_meses',
      cell: (row) => `${row.duracao_meses} meses`,
      className: 'hidden lg:table-cell',
      exportType: 'number',
      header: 'Duração (meses)',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => <EditCursoDialog curso={row} onSave={handleSave} />,
      className: 'w-20',
      header: 'Ações',
      headerClassName: 'w-20',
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description="cursos ativos"
            icon={BookOpen}
            title="Total de Cursos"
            value={coursesList.length}
          />
          <StatsCard
            description="coordenações distintas"
            icon={GraduationCap}
            title="Coordenações"
            value={new Set(coursesList.map((c) => c.coordenacao)).size}
            variant="emerald"
          />
          <StatsCard
            description="polos distintos"
            icon={MapPin}
            title="Polos"
            value={new Set(coursesList.map((c) => c.polo)).size}
            variant="amber"
          />
          <StatsCard
            description="campi distintos"
            icon={University}
            title="Campi"
            value={new Set(coursesList.map((c) => c.campus)).size}
            variant="blue"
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
