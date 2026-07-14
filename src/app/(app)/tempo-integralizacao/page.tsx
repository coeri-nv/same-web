import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchStudentsAction } from '@/lib/actions/students'

import { TempoIntegralizacaoContent } from './tempo-integralizacao-content'

export const metadata: Metadata = {
  title: 'Tempo de Integralização',
}

export default async function MonitoramentoTempoPage() {
  let students: ApiEstudanteDTO[] = []
  let fetchError = false

  const result = await fetchStudentsAction()

  if (result.success) {
    students = result.data
  } else {
    fetchError = true
  }

  return <TempoIntegralizacaoContent fetchError={fetchError} students={students} />
}

export const dynamic = 'force-dynamic'
