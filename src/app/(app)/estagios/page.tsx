import type { Metadata } from 'next'

import type { ApiEstagioDTO } from '@/types/api'

import { fetchEstagiosAction } from '@/lib/actions/estagios'

import { EstagiosContent } from './estagios-content'

export const metadata: Metadata = {
  title: 'Estágios',
}

export default async function EstagiosPage() {
  const result = await fetchEstagiosAction()
  const estagios: ApiEstagioDTO[] = result.success ? result.data : []

  return <EstagiosContent estagios={estagios} initialError={result.success ? null : result.error} />
}

export const dynamic = 'force-dynamic'
