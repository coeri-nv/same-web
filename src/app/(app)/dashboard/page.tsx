'use client'

import { IntegralizationDistribution } from '@/components/charts/integralization-distribution'
import { StudentsByCourse } from '@/components/charts/students-by-course'
import { StudentsBySituation } from '@/components/charts/students-by-situation'
import { RecentStudentsTable } from '@/components/dashboard/recent-students-table'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { students } from '@/lib/mocks/students'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Dashboard</h2>
        <p className="text-muted-foreground text-sm">Visão geral do acompanhamento estudantil</p>
      </div>

      <StatsCards students={students} />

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

      <RecentStudentsTable students={students} />
    </div>
  )
}
