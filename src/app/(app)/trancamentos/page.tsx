import type { Metadata } from 'next'

import { fetchCalendariosAction } from '@/lib/actions/calendarios'
import { fetchStudentsAction } from '@/lib/actions/students'

import { TrancamentosContent } from './trancamentos-content'

export const metadata: Metadata = {
  title: 'Trancamentos',
}

export default async function TrancamentosPage() {
  const [studentsResult, calendariosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCalendariosAction(),
  ])

  return (
    <TrancamentosContent
      initialCalendarios={calendariosResult.success ? calendariosResult.data : []}
      initialCalendariosError={calendariosResult.error}
      initialStudents={studentsResult.success ? studentsResult.data : []}
      initialStudentsError={studentsResult.error}
    />
  )
}

export const dynamic = 'force-dynamic'
