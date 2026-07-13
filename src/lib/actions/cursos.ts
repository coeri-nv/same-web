'use server'

import type { ApiCursoDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that fetches courses from the backend API.
 * Types now match exactly — ApiCursoDTO is the same shape as Curso.
 */
export async function fetchCursosAction(): Promise<ActionResult<ApiCursoDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiCursoDTO[]>>(apiRoutes.curso, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao carregar cursos')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
