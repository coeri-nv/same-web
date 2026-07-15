'use client'

import type { CalendarioSemestre } from '@/types'
import type { ApiEstudanteDTO as Student } from '@/types/api'

import { SuspensionTable } from '@/components/trancamentos/suspension-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { useApiCalendarios } from '@/hooks/use-api-calendarios'
import { useApiStudents } from '@/hooks/use-api-students'

interface TrancamentosContentProps {
  fetchError?: boolean
  initialCalendarios: CalendarioSemestre[]
  initialStudents: Student[]
}

export function TrancamentosContent({
  fetchError,
  initialCalendarios,
  initialStudents,
}: TrancamentosContentProps) {
  const {
    error: studentsError,
    errorDetails: studentsErrorDetails,
    errorMessage: studentsErrorMessage,
    loading: refetchingStudents,
    refetch: refetchStudents,
    students,
  } = useApiStudents({ initialError: fetchError, initialStudents })

  const {
    calendarios,
    error: calendariosError,
    errorDetails: calendariosErrorDetails,
    errorMessage: calendariosErrorMessage,
    loading: refetchingCalendarios,
    refetch: refetchCalendarios,
  } = useApiCalendarios({ initialCalendarios, initialError: fetchError })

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
