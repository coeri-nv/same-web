import type { Metadata } from 'next'

import { SistemaIndisponivelContent } from './sistema-indisponivel-content'

export const metadata: Metadata = {
  title: 'Sistema Indisponível',
}

export default function SistemaIndisponivelPage() {
  return <SistemaIndisponivelContent />
}
