'use client'

import type { ApiError } from '@/lib/api'
import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { CoursesByDuration } from '@/components/charts/courses-by-duration'
import { IntegralizationDistribution } from '@/components/charts/integralization-distribution'
import { StudentsByCourse } from '@/components/charts/students-by-course'
import { StudentsBySituation } from '@/components/charts/students-by-situation'
import { CourseStatsCards } from '@/components/dashboard/course-stats-cards'
import { FrequenciasWidget } from '@/components/dashboard/frequencias-widget'
import { RecentStudentsTable } from '@/components/dashboard/recent-students-table'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useApiCursos } from '@/hooks/use-api-cursos'
import { useApiStudents } from '@/hooks/use-api-students'

interface DashboardContentProps {
  cursos: Curso[]
  frequencias: Frequencia[]
  /** Structured API error from the initial courses fetch */
  initialCursosError?: ApiError | null
  initialStudentsError?: ApiError | null
  students: Student[]
}

export function DashboardContent({
  cursos: initialCursos,
  frequencias,
  initialCursosError,
  initialStudentsError,
  students: initialStudents,
}: DashboardContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetchingStudents,
    refetch: refetchStudents,
    students,
  } = useApiStudents({ initialError: initialStudentsError, initialStudents })

  const {
    cursos,
    error: cursosError,
    errorDetails: cursosErrorDetails,
    errorMessage: cursosErrorMessage,
    loading: refetchingCursos,
    refetch: refetchCursos,
  } = useApiCursos({ initialCursos, initialError: initialCursosError })

  return (
    <div className="space-y-6">
      <PageHeader description="Visão geral do acompanhamento estudantil" title="Dashboard" />

      {/* Error banner */}
      {(error || cursosError) && (
        <ErrorBanner
          error={errorDetails || cursosErrorDetails}
          loading={refetchingStudents || refetchingCursos}
          message={
            !errorDetails && !cursosErrorDetails ? errorMessage || cursosErrorMessage : undefined
          }
          onRetry={() => {
            if (error) void refetchStudents()
            if (cursosError) void refetchCursos()
          }}
        />
      )}

      <FadeIn delay={50}>
        <StatsCards students={students} />
      </FadeIn>

      <FadeIn delay={75}>
        <CourseStatsCards cursos={cursos} />
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-6 md:grid-cols-2">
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
                      Distribuição das matrículas por situação acadêmica
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-12 md:pb-24 xl:pb-18 2xl:pb-14">
              <StudentsBySituation students={students} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Cursos por Duração
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Distribuição dos cursos por prazo normal de integralização em semestres
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CoursesByDuration cursos={cursos} />
            </CardContent>
          </Card>
        </div>
      </FadeIn>

      <FadeIn delay={140}>
        <div className="grid gap-6 md:grid-cols-2">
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
              <StudentsByCourse maxBars={5} students={students} />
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

      <FadeIn delay={160}>
        <FrequenciasWidget frequencias={frequencias} />
      </FadeIn>

      <FadeIn delay={180}>
        <RecentStudentsTable students={students} />
      </FadeIn>
    </div>
  )
}
