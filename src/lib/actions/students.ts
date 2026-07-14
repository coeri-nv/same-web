'use server'

import type { ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that fetches a single student by ID.
 * Tries fetching by ID first; falls back to searching the full list.
 * Returns `null` data when the student is not found (404).
 */
export async function fetchStudentByIdAction(
  id: string,
): Promise<ActionResult<ApiEstudanteDTO | null>> {
  try {
    // Try direct fetch by ID first
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO>>(
      dynamicApiRoutes.estudantePorId(id),
      { cache: 'no-store' },
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    // Fallback: fetch the full list and search by ID
    const listResult = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (listResult.ok && listResult.data) {
      const student = listResult.data.data.find((s) => s.id === id) ?? null

      return {
        data: student,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(listResult, 'Falha ao carregar perfil do estudante')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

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
