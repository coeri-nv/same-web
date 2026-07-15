import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchStudentsAction } from '@/lib/actions/students'

import { ConcluintesContent } from './concluintes-content'

export const metadata: Metadata = {
  title: 'Concluintes',
}

export default async function ConcluintesPage() {
  let students: ApiEstudanteDTO[] = []
  let fetchError = false

  const result = await fetchStudentsAction()

  if (result.success) {
    students = result.data
  } else {
    fetchError = true
  }

  return <ConcluintesContent fetchError={fetchError} students={students} />
}

export const dynamic = 'force-dynamic'
