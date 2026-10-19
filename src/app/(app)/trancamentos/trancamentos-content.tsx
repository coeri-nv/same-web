'use client'

import type { ApiError } from '@/lib/api'
import type { CalendarioSemestre } from '@/types'
import type { ApiEstudanteDTO as Student } from '@/types/api'

import { ObservationCard } from '@/components/observation-card'
import { SuspensionTable } from '@/components/trancamentos/suspension-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import { FallbackLegend } from '@/components/ui/fallback-indicator'
import { PageHeader } from '@/components/ui/page-header'
import { useApiCalendarios } from '@/hooks/use-api-calendarios'
import { useApiStudents } from '@/hooks/use-api-students'
import {
  LEGEND_FALLBACK_TEXT_TRANCAMENTO,
  LEGEND_SUBJECT_TRANCAMENTO,
} from '@/lib/fallback-messages'

interface TrancamentosContentProps {
  initialCalendarios: CalendarioSemestre[]
  /** Structured API error from the initial calendars fetch */
  initialCalendariosError?: ApiError | null
  initialStudents: Student[]
  /** Structured API error from the initial students fetch */
  initialStudentsError?: ApiError | null
}

export function TrancamentosContent({
  initialCalendarios,
  initialCalendariosError,
  initialStudents,
  initialStudentsError,
}: TrancamentosContentProps) {
  const {
    error: studentsError,
    errorDetails: studentsErrorDetails,
    errorMessage: studentsErrorMessage,
    loading: refetchingStudents,
    refetch: refetchStudents,
    students,
  } = useApiStudents({ initialError: initialStudentsError, initialStudents })

  const {
    calendarios,
    error: calendariosError,
    errorDetails: calendariosErrorDetails,
    errorMessage: calendariosErrorMessage,
    loading: refetchingCalendarios,
    refetch: refetchCalendarios,
  } = useApiCalendarios({ initialCalendarios, initialError: initialCalendariosError })

  const error = studentsError || calendariosError

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento de estudantes com matrícula trancada"
        title="Trancamentos"
      />

      {/* Error banner */}
      {error && (
        <ErrorBanner
          error={studentsErrorDetails || calendariosErrorDetails}
          loading={refetchingStudents || refetchingCalendarios}
          message={
            !studentsErrorDetails && !calendariosErrorDetails
              ? studentsErrorMessage || calendariosErrorMessage
              : undefined
          }
          onRetry={() => {
            if (studentsError) void refetchStudents()
            if (calendariosError) void refetchCalendarios()
          }}
        />
      )}

      <FadeIn delay={0}>
        <ObservationCard>
          <p>
            Acompanha os estudantes com matrícula <strong>trancada</strong> e a vigência do
            trancamento, que cobre <strong>2 semestres consecutivos</strong> do calendário
            acadêmico.
          </p>
          <p className="text-muted-foreground mt-2 text-xs">
            <strong>Cálculo das datas:</strong> O sistema tenta usar o{' '}
            <strong>calendário acadêmico</strong> (semestres cadastrados) para determinar a vigência
            de 2 semestres do trancamento. Caso o calendário não esteja disponível ou o semestre não
            esteja cadastrado, utiliza um período estimado de{' '}
            <strong>12 meses (~2 semestres)</strong> como estimativa.
          </p>
          <FallbackLegend
            fallbackText={LEGEND_FALLBACK_TEXT_TRANCAMENTO}
            subject={LEGEND_SUBJECT_TRANCAMENTO}
          />
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={50}>
        <SuspensionTable
          onRefresh={() => {
            void refetchStudents()
            void refetchCalendarios()
          }}
          refreshing={refetchingStudents || refetchingCalendarios}
          semestres={calendarios}
          students={students}
        />
      </FadeIn>
    </div>
  )
}
