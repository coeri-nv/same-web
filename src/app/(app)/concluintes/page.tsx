import type { Metadata } from 'next'

import { ConcluintesContent } from './concluintes-content'

export const metadata: Metadata = {
  title: 'Concluintes',
}

export default function ConcluintesPage() {
  return <ConcluintesContent />
}

export const dynamic = 'force-dynamic'
