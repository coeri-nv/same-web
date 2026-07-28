import type { Metadata } from 'next'

import type { ApiCursoDTO, ApiEstudanteDTO } from '@/types/api'

import { fetchCalendariosAction } from '@/lib/actions/calendarios'
import { fetchCursosAction } from '@/lib/actions/cursos'
import { fetchStudentsAction } from '@/lib/actions/students'

import { RiscoPrazoContent } from './risco-prazo-content'

export const metadata: Metadata = {
  title: 'Risco de Prazo',
}

export default async function RiscoPrazoPage() {
  let students: ApiEstudanteDTO[] = []
  let cursos: ApiCursoDTO[] = []
  let fetchError = false

  const [studentsResult, cursosResult, calendariosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCursosAction(),
    fetchCalendariosAction(),
  ])

  if (studentsResult.success && cursosResult.success) {
    students = studentsResult.data
    cursos = cursosResult.data
  } else {
    fetchError = true
  }

  return (
    <RiscoPrazoContent
      cursos={cursos}
      fetchError={fetchError}
      initialCalendarios={calendariosResult.success ? calendariosResult.data : []}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
