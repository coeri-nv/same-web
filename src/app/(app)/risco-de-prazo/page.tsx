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
  const [studentsResult, cursosResult, calendariosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCursosAction(),
    fetchCalendariosAction(),
  ])

  const students: ApiEstudanteDTO[] = studentsResult.success ? studentsResult.data : []
  const cursos: ApiCursoDTO[] = cursosResult.success ? cursosResult.data : []

  return (
    <RiscoPrazoContent
      cursos={cursos}
      initialCalendarios={calendariosResult.success ? calendariosResult.data : []}
      initialCalendariosError={calendariosResult.error}
      initialCursosError={cursosResult.error}
      initialStudentsError={studentsResult.error}
      students={students}
    />
  )
}

export const dynamic = 'force-dynamic'
