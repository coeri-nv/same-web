import type { Metadata } from 'next'

import type { ApiCursoDTO, ApiEstagioDTO, ApiEstudanteDTO, ApiFrequenciaDTO } from '@/types/api'

import { fetchCursosAction } from '@/lib/actions/cursos'
import { fetchEstagiosAction } from '@/lib/actions/estagios'
import { fetchFrequenciasAction } from '@/lib/actions/frequencias'
import { fetchStudentsAction } from '@/lib/actions/students'

import { DashboardContent } from './dashboard-content'

export const metadata: Metadata = {
  title: 'Dashboard',
}

export default async function DashboardPage() {
  const [studentsResult, cursosResult, frequenciasResult, estagiosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCursosAction(),
    fetchFrequenciasAction(),
    fetchEstagiosAction(),
  ])

  const students: ApiEstudanteDTO[] = studentsResult.success ? studentsResult.data : []
  const cursos: ApiCursoDTO[] = cursosResult.success ? cursosResult.data : []
  const frequencias: ApiFrequenciaDTO[] = frequenciasResult.success ? frequenciasResult.data : []
  const estagios: ApiEstagioDTO[] = estagiosResult.success ? estagiosResult.data : []

  return (
    <DashboardContent
      cursos={cursos}
      estagios={estagios}
      frequencias={frequencias}
      initialCursosError={cursosResult.error}
      initialEstagiosError={estagiosResult.error}
      initialFrequenciasError={frequenciasResult.error}
      initialStudentsError={studentsResult.error}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
