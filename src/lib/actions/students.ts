'use server'

import type { ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that fetches students from the backend API.
 * Types now match exactly — ApiEstudanteDTO is the same shape as Student.
 */
export async function fetchStudentsAction(): Promise<ActionResult<ApiEstudanteDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data.filter((dto) => dto.matriculas.length > 0),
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
