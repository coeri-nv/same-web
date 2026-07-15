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

  const fetchError = !studentsResult.success || !calendariosResult.success

  return (
    <TrancamentosContent
      fetchError={fetchError}
      initialCalendarios={calendariosResult.success ? calendariosResult.data : []}
      initialStudents={studentsResult.success ? studentsResult.data : []}
    />
  )
}

export const dynamic = 'force-dynamic'
