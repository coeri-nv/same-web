import type { Metadata } from 'next'

import type { ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { StudentsContent } from './students-content'

export const metadata: Metadata = {
  title: 'Estudantes',
}

export default async function StudentsPage() {
  let students: ApiEstudanteDTO[] = []
  let fetchError = false

  try {
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      // Filter only students with at least one matrícula
      students = result.data.data.filter((dto) => dto.matriculas.length > 0)
    } else {
      fetchError = true
    }
  } catch {
    fetchError = true
  }

  return <StudentsContent fetchError={fetchError} students={students} />
}

export const dynamic = 'force-dynamic'
