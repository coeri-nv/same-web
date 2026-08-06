import type { Metadata } from 'next'

import type { ApiCursoDTO, ApiEstudanteDTO, ApiFrequenciaDTO } from '@/types/api'

import { fetchCursosAction } from '@/lib/actions/cursos'
import { fetchFrequenciasAction } from '@/lib/actions/frequencias'
import { fetchStudentsAction } from '@/lib/actions/students'

import { DashboardContent } from './dashboard-content'

export const metadata: Metadata = {
  title: 'Dashboard',
}

export default async function DashboardPage() {
  let students: ApiEstudanteDTO[] = []
  let cursos: ApiCursoDTO[] = []
  let frequencias: ApiFrequenciaDTO[] = []
  let fetchError = false

  const [studentsResult, cursosResult, frequenciasResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCursosAction(),
    fetchFrequenciasAction(),
  ])

  if (studentsResult.success && cursosResult.success) {
    students = studentsResult.data
    cursos = cursosResult.data
  } else {
    fetchError = true
  }

  if (frequenciasResult.success) {
    frequencias = frequenciasResult.data
  }

  return (
    <DashboardContent
      cursos={cursos}
      fetchError={fetchError}
      frequencias={frequencias}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
