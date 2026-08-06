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
  let frequencias: ApiFrequenciaDTO[] = []
  let cursos: ApiCursoDTO[] = []
  let students: ApiEstudanteDTO[] = []
  let fetchError = false

  const [frequenciasResult, cursosResult, studentsResult] = await Promise.all([
    fetchFrequenciasAction(),
    fetchCursosAction(),
    fetchStudentsAction(),
  ])

  if (frequenciasResult.success) {
    frequencias = frequenciasResult.data
  } else {
    fetchError = true
  }

  if (cursosResult.success) {
    cursos = cursosResult.data
  }

  if (studentsResult.success) {
    students = studentsResult.data
  }

  return (
    <FrequenciasContent
      cursos={cursos}
      fetchError={fetchError}
      initialFrequencias={frequencias}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
