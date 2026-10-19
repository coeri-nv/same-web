import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchCalendariosAction } from '@/lib/actions/calendarios'
import { fetchStudentsAction } from '@/lib/actions/students'

import { TempoIntegralizacaoContent } from './tempo-integralizacao-content'

export const metadata: Metadata = {
  title: 'Tempo de Integralização',
}

export default async function MonitoramentoTempoPage() {
  const [studentsResult, calendariosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCalendariosAction(),
  ])

  const students: ApiEstudanteDTO[] = studentsResult.success ? studentsResult.data : []

  return (
    <TempoIntegralizacaoContent
      initialCalendarios={calendariosResult.success ? calendariosResult.data : []}
      initialCalendariosError={calendariosResult.error}
      initialStudentsError={studentsResult.error}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
