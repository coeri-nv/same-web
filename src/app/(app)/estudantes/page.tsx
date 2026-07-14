import type { Metadata } from 'next'

import type { ApiEstudanteDTO } from '@/types/api'

import { fetchStudentsAction } from '@/lib/actions/students'

import { StudentsContent } from './students-content'

export const metadata: Metadata = {
  title: 'Estudantes',
}

export default async function StudentsPage() {
  let students: ApiEstudanteDTO[] = []
  let fetchError = false

  const result = await fetchStudentsAction()

  if (result.success) {
    students = result.data
  } else {
    fetchError = true
  }

  return <StudentsContent fetchError={fetchError} students={students} />
}

export const dynamic = 'force-dynamic'
