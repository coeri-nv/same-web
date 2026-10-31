'use client'

import { BookOpen, Briefcase, ListChecks } from 'lucide-react'

import type { ApiError } from '@/lib/api'
import type {
  ApiCursoDTO as Curso,
  ApiEstagioDTO as Estagio,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { CoursesByDuration } from '@/components/charts/courses-by-duration'
import { EstagiosPorCurso } from '@/components/charts/estagios-por-curso'
import { EstagiosPorMes } from '@/components/charts/estagios-por-mes'
import { EstagiosPorSituacao } from '@/components/charts/estagios-por-situacao'
import { EstagiosPorTipo } from '@/components/charts/estagios-por-tipo'
import { EstagiosPrazo } from '@/components/charts/estagios-prazo'
import { IntegralizationDistribution } from '@/components/charts/integralization-distribution'
import { StudentsByCourse } from '@/components/charts/students-by-course'
import { StudentsBySituation } from '@/components/charts/students-by-situation'
import { EstagiosWidget } from '@/components/dashboard/estagios-widget'
import { FrequenciasWidget } from '@/components/dashboard/frequencias-widget'
import { RecentStudentsTable } from '@/components/dashboard/recent-students-table'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useApiCursos } from '@/hooks/use-api-cursos'
import { useApiEstagios } from '@/hooks/use-api-estagios'
import { useApiStudents } from '@/hooks/use-api-students'

interface DashboardContentProps {
  cursos: Curso[]
  estagios: Estagio[]
  frequencias: Frequencia[]
  /** Structured API error from the initial courses fetch */
  initialCursosError?: ApiError | null
  /** Structured API error from the initial estágios fetch */
  initialEstagiosError?: ApiError | null
  initialStudentsError?: ApiError | null
  students: Student[]
}

export function DashboardContent({
  cursos: initialCursos,
  estagios: initialEstagios,
  frequencias,
  initialCursosError,
  initialEstagiosError,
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

  const {
    error: estagiosError,
    errorDetails: estagiosErrorDetails,
    errorMessage: estagiosErrorMessage,
    estagios,
    loading: refetchingEstagios,
    refetch: refetchEstagios,
  } = useApiEstagios({
    initialError: initialEstagiosError,
    initialEstagios,
  })

  return (
    <div className="space-y-6">
      <PageHeader description="Visão geral do acompanhamento estudantil" title="Dashboard" />

      {/* Error banner */}
      {(error || cursosError || estagiosError) && (
        <ErrorBanner
          error={errorDetails || cursosErrorDetails || estagiosErrorDetails}
          loading={refetchingStudents || refetchingCursos || refetchingEstagios}
          message={
            estagiosErrorDetails || cursosErrorDetails || errorDetails
              ? undefined
              : errorMessage || cursosErrorMessage || estagiosErrorMessage
          }
          onRetry={() => {
            if (error) void refetchStudents()
            if (cursosError) void refetchCursos()
            if (estagiosError) void refetchEstagios()
          }}
        />
      )}

      {/* ============================== MATRÍCULAS ============================== */}
      <SectionHeading
        description="Estudantes e matrículas importadas do relatório de matrículas"
        icon={BookOpen}
        title="Matrículas"
      />

      <FadeIn>
        <StatsCards students={students} />
      </FadeIn>

      <FadeIn>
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

      <FadeIn>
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

      <FadeIn>
        <RecentStudentsTable students={students} />
      </FadeIn>

      {/* ============================= FREQUÊNCIAS ============================= */}
      <SectionHeading
        description="Panorama das frequências importadas do relatório de frequências"
        icon={ListChecks}
        title="Frequências"
      />

      <FadeIn>
        <FrequenciasWidget frequencias={frequencias} />
      </FadeIn>

      {/* ============================== ESTÁGIOS ============================== */}
      <SectionHeading
        description="Panorama dos estágios importados do relatório de estágios, com foco no prazo"
        icon={Briefcase}
        title="Estágios"
      />

      <FadeIn>
        <EstagiosWidget estagios={estagios} />
      </FadeIn>

      <FadeIn>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Estágios por Prazo
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Em dia (em andamento ou finalizado), Atrasados (previsão vencida sem
                      fechamento) e Futuros (início futuro)
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-12 md:pb-24 xl:pb-18 2xl:pb-14">
              <EstagiosPrazo estagios={estagios} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Estágios por Situação
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Distribuição pela situação registrada no relatório (Iniciado, Finalizado,
                      etc.)
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-12 md:pb-24 xl:pb-18 2xl:pb-14">
              <EstagiosPorSituacao estagios={estagios} />
            </CardContent>
          </Card>
        </div>
      </FadeIn>

      <FadeIn>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Estágios por Tipo
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Obrigatório vs. Não Obrigatório
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-12 md:pb-24 xl:pb-18 2xl:pb-14">
              <EstagiosPorTipo estagios={estagios} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                Estágios por Curso
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Quantidade de estágios agrupados por curso do relatório
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EstagiosPorCurso estagios={estagios} maxBars={5} />
            </CardContent>
          </Card>
        </div>
      </FadeIn>

      <FadeIn>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              Estágios por Mês de Início
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                  </TooltipTrigger>
                  <TooltipContent className="text-xs" side="top">
                    Evolução mensal dos estágios iniciados, pela data de início do relatório (meses
                    sem iniciativas ficam em zero, para acompanhar a trajetória completa)
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EstagiosPorMes estagios={estagios} />
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}

/** Título de seção do dashboard: separa visualmente Matrículas · Frequências · Estágios. */
function SectionHeading({
  description,
  icon: Icon,
  title,
}: {
  description: string
  icon: React.ComponentType<{ className?: string }>
  title: string
}) {
  return (
    <FadeIn className="border-b">
      <div className="flex items-center gap-3 pb-3">
        <div className="bg-primary/10 text-primary rounded-lg p-2">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          <p className="text-muted-foreground text-xs">{description}</p>
        </div>
      </div>
    </FadeIn>
  )
}
