import type { Metadata } from 'next'

import { TrancamentosContent } from './trancamentos-content'

export const metadata: Metadata = {
  title: 'Trancamentos',
}

export default function TrancamentosPage() {
  return <TrancamentosContent />
}

export const dynamic = 'force-dynamic'
