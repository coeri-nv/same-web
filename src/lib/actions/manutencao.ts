'use server'

import type { ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that deletes all calendar semesters via the backend API.
 */
export async function deleteAllCalendariosAction(): Promise<ActionResult<{ message: string }>> {
  try {
    const result = await serverApi.delete<ApiResponse<{ message: string }>>(
      apiRoutes.manutencaoCalendarios,
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao apagar calendários')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that deletes all courses via the backend API.
 */
export async function deleteAllCursosAction(): Promise<ActionResult<{ message: string }>> {
  try {
    const result = await serverApi.delete<ApiResponse<{ message: string }>>(
      apiRoutes.manutencaoCursos,
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao apagar cursos')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that deletes all students and enrollments via the backend API.
 */
export async function resetEstudantesAction(): Promise<ActionResult<{ message: string }>> {
  try {
    const result = await serverApi.delete<ApiResponse<{ message: string }>>(
      apiRoutes.manutencaoEstudantes,
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao resetar estudantes')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
