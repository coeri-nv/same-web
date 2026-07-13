import type { Metadata } from 'next'

import type { ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { mapApiResponseToStudents } from '@/lib/mappers'

import { StudentsContent } from './students-content'

export const metadata: Metadata = {
  title: 'Estudantes',
}

export default async function StudentsPage() {
  let students: ReturnType<typeof mapApiResponseToStudents> = []
  let fetchError = false

  try {
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      students = mapApiResponseToStudents(result.data)
    } else {
      fetchError = true
    }
  } catch {
    fetchError = true
  }

  return <StudentsContent fetchError={fetchError} students={students} />
}

export const dynamic = 'force-dynamic'
