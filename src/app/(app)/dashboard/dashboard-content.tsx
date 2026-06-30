'use client'

import { IntegralizationDistribution } from '@/components/charts/integralization-distribution'
import { StudentsByCourse } from '@/components/charts/students-by-course'
import { StudentsBySituation } from '@/components/charts/students-by-situation'
import { RecentStudentsTable } from '@/components/dashboard/recent-students-table'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { students } from '@/lib/mocks/students'

export function DashboardContent() {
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
            onExport={(format) => {
              console.log('Exportar', format)
            }}
          />
        </div>
      </FadeIn>

      <FadeIn delay={170}>
        <RecentStudentsTable students={students} />
      </FadeIn>
    </div>
  )
}
