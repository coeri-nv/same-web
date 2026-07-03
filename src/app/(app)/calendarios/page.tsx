import type { Metadata } from 'next'

import { CalendariosContent } from './calendarios-content'

export const metadata: Metadata = {
  title: 'Calendários',
}

export default function CalendariosPage() {
  return <CalendariosContent />
}
