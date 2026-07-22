import type { Metadata } from 'next'

import { ManutencaoContent } from './manutencao-content'

export const metadata: Metadata = {
  title: 'Manutenção',
}

export default function ManutencaoPage() {
  return <ManutencaoContent />
}

export const dynamic = 'force-dynamic'
