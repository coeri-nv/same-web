'use client'

import type { Column } from '@/components/ui/data-table'
import type { Student } from '@/types'

import { IntegralizationDistribution } from '@/components/charts/integralization-distribution'
import { StudentsByCourse } from '@/components/charts/students-by-course'
import { StudentsBySituation } from '@/components/charts/students-by-situation'
import { RecentStudentsTable } from '@/components/dashboard/recent-students-table'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { students } from '@/lib/mocks/students'
import { getStudentCourses } from '@/lib/utils'

export function DashboardContent() {
  const exportColumns: Column<Student>[] = [
    {
      accessorKey: 'nome_estudante',
      exportAccessor: (row) => `${row.nome_estudante} (${row.matricula})`,
      exportType: 'string',
      header: 'Aluno',
    },
    {
      accessorKey: 'curso',
      exportAccessor: (row) => getStudentCourses(row),
      header: 'Cursos',
    },
    { accessorKey: 'situacao', header: 'Situação' },
    {
      accessorKey: 'integralizacao_porcentagem_disciplinas',
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(exportColumns),
    data: students.slice(0, 5),
    reportKey: 'dashboard-estudantes',
    title: 'Dashboard - Últimos Estudantes',
  })

  return (
    <div className="space-y-6">
      <PageHeader description="Visão geral do acompanhamento estudantil" title="Dashboard" />

      <FadeIn delay={50}>
        <StatsCards students={students} />
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Estudantes por Situação</CardTitle>
            </CardHeader>
            <CardContent>
              <StudentsBySituation students={students} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Estudantes por Curso</CardTitle>
            </CardHeader>
            <CardContent>
              <StudentsByCourse students={students} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Distribuição da Integralização</CardTitle>
            </CardHeader>
            <CardContent>
              <IntegralizationDistribution students={students} />
            </CardContent>
          </Card>
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="dashboard-estudantes"
            loading={exportLoading}
            onExport={handleExport}
          />
        </div>
      </FadeIn>

      <FadeIn delay={170}>
        <RecentStudentsTable students={students} />
      </FadeIn>
    </div>
  )
}
