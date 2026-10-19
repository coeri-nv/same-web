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
  const [studentsResult, cursosResult, frequenciasResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCursosAction(),
    fetchFrequenciasAction(),
  ])

  const students: ApiEstudanteDTO[] = studentsResult.success ? studentsResult.data : []
  const cursos: ApiCursoDTO[] = cursosResult.success ? cursosResult.data : []
  const frequencias: ApiFrequenciaDTO[] = frequenciasResult.success ? frequenciasResult.data : []

  return (
    <DashboardContent
      cursos={cursos}
      frequencias={frequencias}
      initialCursosError={cursosResult.error}
      initialStudentsError={studentsResult.error}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
