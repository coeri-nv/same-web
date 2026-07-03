import type { Metadata } from 'next'

import { RiscoPrazoContent } from './risco-prazo-content'

export const metadata: Metadata = {
  title: 'Risco de Prazo',
}

export default function RiscoPrazoPage() {
  return <RiscoPrazoContent />
}

export const dynamic = 'force-dynamic'
