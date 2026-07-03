import type { Metadata } from 'next'

import { StudentsContent } from './students-content'

export const metadata: Metadata = {
  title: 'Estudantes',
}

export default function StudentsPage() {
  return <StudentsContent />
}

export const dynamic = 'force-dynamic'
