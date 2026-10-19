import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchStudentsAction } from '@/lib/actions/students'

import { ConcluintesContent } from './concluintes-content'

export const metadata: Metadata = {
  title: 'Concluintes',
}

export default async function ConcluintesPage() {
  const result = await fetchStudentsAction()
  const students: ApiEstudanteDTO[] = result.success ? result.data : []

  return (
    <ConcluintesContent initialError={result.success ? null : result.error} students={students} />
  )
}

export const dynamic = 'force-dynamic'
