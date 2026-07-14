import type { Metadata } from 'next'

import type { ApiCursoDTO } from '@/types/api'

import { fetchCursosAction, fetchEnrollmentCountsAction } from '@/lib/actions/cursos'

import { CursosContent } from './cursos-content'

export const metadata: Metadata = {
  title: 'Cursos',
}

export default async function CursosPage() {
  let cursos: ApiCursoDTO[] = []
  let fetchError = false
  let studentCountMap: Record<string, number> = {}

  const cursosResult = await fetchCursosAction()

  if (cursosResult.success) {
    cursos = cursosResult.data
  } else {
    fetchError = true
  }

  // Count how many students are linked to each course (non-critical — if it fails, delete button stays active)
  if (!fetchError) {
    const enrollmentResult = await fetchEnrollmentCountsAction()
    if (enrollmentResult.success) {
      studentCountMap = enrollmentResult.data
    }
  }

  return <CursosContent cursos={cursos} fetchError={fetchError} studentCountMap={studentCountMap} />
}

export const dynamic = 'force-dynamic'
