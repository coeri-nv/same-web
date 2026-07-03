import type { Metadata } from 'next'

import { ImportacoesContent } from './importacoes-content'

export const metadata: Metadata = {
  title: 'Importações',
}

export default function ImportacoesPage() {
  return <ImportacoesContent />
}

export const dynamic = 'force-dynamic'
