import type { Metadata } from 'next'

import type { ApiCursoDTO, ApiEstudanteDTO } from '@/types/api'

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

  const [studentsResult, cursosResult] = await Promise.all([
    fetchStudentsAction(),
    fetchCursosAction(),
  ])

  if (studentsResult.success && cursosResult.success) {
    students = studentsResult.data
    cursos = cursosResult.data
  } else {
    fetchError = true
  }

  return <RiscoPrazoContent cursos={cursos} fetchError={fetchError} students={students} />
}

export const dynamic = 'force-dynamic'
