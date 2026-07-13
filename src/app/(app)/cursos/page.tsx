import type { Metadata } from 'next'

import type { ApiCursoDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { CursosContent } from './cursos-content'

export const metadata: Metadata = {
  title: 'Cursos',
}

export default async function CursosPage() {
  let cursos: ApiCursoDTO[] = []
  let fetchError = false

  try {
    const result = await serverApi.get<ApiResponse<ApiCursoDTO[]>>(apiRoutes.curso, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      cursos = result.data.data
    } else {
      fetchError = true
    }
  } catch {
    fetchError = true
  }

  return <CursosContent cursos={cursos} fetchError={fetchError} />
}

export const dynamic = 'force-dynamic'
