'use server'

import type { Curso } from '@/types'
import type { ApiCursoDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { mapApiResponseToCursos } from '@/lib/mappers'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that fetches courses from the backend API.
 * Can be called from client components without exposing the backend URL.
 *
 * Always returns a structured ActionResult with full ApiError details,
 * including validation field errors from the API.
 */
export async function fetchCursosAction(): Promise<ActionResult<Curso[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiCursoDTO[]>>(apiRoutes.curso, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: mapApiResponseToCursos(result.data),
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
