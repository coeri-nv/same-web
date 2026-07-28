import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchCalendariosAction } from '@/lib/actions/calendarios'
import { fetchStudentsAction } from '@/lib/actions/students'

import { TempoIntegralizacaoContent } from './tempo-integralizacao-content'

export const metadata: Metadata = {
  title: 'Tempo de Integralização',
}

export default async function MonitoramentoTempoPage() {
  let students: ApiEstudanteDTO[] = []
  let fetchError = false

  const [studentsResult, calendariosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCalendariosAction(),
  ])

  if (studentsResult.success) {
    students = studentsResult.data
  } else {
    fetchError = true
  }

  return (
    <TempoIntegralizacaoContent
      fetchError={fetchError}
      initialCalendarios={calendariosResult.success ? calendariosResult.data : []}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
