import type { Metadata } from 'next'

import { TempoIntegralizacaoContent } from './tempo-integralizacao-content'

export const metadata: Metadata = {
  title: 'Tempo de Integralização',
}

export default function MonitoramentoTempoPage() {
  return <TempoIntegralizacaoContent />
}

export const dynamic = 'force-dynamic'
