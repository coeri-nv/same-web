'use server'

import type { Student } from '@/types'
import type { ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { mapApiResponseToStudents } from '@/lib/mappers'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that fetches students from the backend API.
 * Can be called from client components without exposing the backend URL.
 *
 * Always returns a structured ActionResult with full ApiError details,
 * including validation field errors from the API.
 */
export async function fetchStudentsAction(): Promise<ActionResult<Student[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: mapApiResponseToStudents(result.data),
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao carregar estudantes')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
