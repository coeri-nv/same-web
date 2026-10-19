import type { Metadata } from 'next'

import type { ApiCursoDTO, ApiEstudanteDTO, ApiFrequenciaDTO } from '@/types/api'

import { fetchCursosAction } from '@/lib/actions/cursos'
import { fetchFrequenciasAction } from '@/lib/actions/frequencias'
import { fetchStudentsAction } from '@/lib/actions/students'

import { FrequenciasContent } from './frequencias-content'

export const metadata: Metadata = {
  title: 'Frequências',
}

export default async function FrequenciasPage() {
  const [frequenciasResult, cursosResult, studentsResult] = await Promise.all([
    fetchFrequenciasAction(),
    fetchCursosAction(),
    fetchStudentsAction(),
  ])

  const frequencias: ApiFrequenciaDTO[] = frequenciasResult.success ? frequenciasResult.data : []
  const cursos: ApiCursoDTO[] = cursosResult.success ? cursosResult.data : []
  const students: ApiEstudanteDTO[] = studentsResult.success ? studentsResult.data : []

  return (
    <FrequenciasContent
      cursos={cursos}
      initialError={frequenciasResult.success ? null : frequenciasResult.error}
      initialFrequencias={frequencias}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
