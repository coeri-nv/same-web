import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchStudentsAction } from '@/lib/actions/students'

import { StudentsContent } from './students-content'

export const metadata: Metadata = {
  title: 'Estudantes',
}

export default async function StudentsPage() {
  const result = await fetchStudentsAction()
  const students: ApiEstudanteDTO[] = result.success ? result.data : []

  return <StudentsContent initialError={result.success ? null : result.error} students={students} />
}

export const dynamic = 'force-dynamic'
