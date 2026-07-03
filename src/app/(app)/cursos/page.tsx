import type { Metadata } from 'next'

import { CursosContent } from './cursos-content'

export const metadata: Metadata = {
  title: 'Cursos',
}

export default function CursosPage() {
  return <CursosContent />
}

export const dynamic = 'force-dynamic'
