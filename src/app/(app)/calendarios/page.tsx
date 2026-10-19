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
      initialCalendarios={result.success ? result.data : []}
      initialError={result.success ? null : result.error}
    />
  )
}
