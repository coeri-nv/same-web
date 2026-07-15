import type { Metadata } from 'next'

import { fetchCalendariosAction } from '@/lib/actions/calendarios'

import { CalendariosContent } from './calendarios-content'

export const metadata: Metadata = {
  title: 'Calendários',
}

export default async function CalendariosPage() {
  const result = await fetchCalendariosAction()

  return (
    <CalendariosContent
      fetchError={!result.success}
      initialCalendarios={result.success ? result.data : []}
    />
  )
}
