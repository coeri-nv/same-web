'use client'

import { IntegralizationDistribution } from '@/components/charts/integralization-distribution'
import { StudentsByCourse } from '@/components/charts/students-by-course'
import { StudentsBySituation } from '@/components/charts/students-by-situation'
import { RecentStudentsTable } from '@/components/dashboard/recent-students-table'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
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
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Estudantes por Situação
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Distribuição das matrículas por situação acadêmica (Cursando, Trancado,
                      Concluinte, etc.)
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StudentsBySituation students={students} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Estudantes por Curso
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Quantidade de matrículas ativas agrupadas por curso
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StudentsByCourse students={students} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Distribuição da Integralização
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Faixas de percentual de disciplinas integralizadas pelas matrículas
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <IntegralizationDistribution students={students} />
            </CardContent>
          </Card>
        </div>
      </FadeIn>

      <FadeIn delay={170}>
        <RecentStudentsTable students={students} />
      </FadeIn>
    </div>
  )
}
