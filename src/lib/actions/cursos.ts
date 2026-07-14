'use server'

import type { ApiCursoDTO, ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that deletes a course via the backend API.
 */
export async function deleteCursoAction(id: string): Promise<ActionResult<null>> {
  try {
    const result = await serverApi.delete<ApiResponse<null>>(dynamicApiRoutes.cursoPorId(id))

    if (result.ok) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao excluir curso')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that fetches courses from the backend API.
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

/**
 * Server Action that computes how many enrollments are linked to each course.
 * Used on the cursos page to disable the delete button for courses with active enrollments.
 */
export async function fetchEnrollmentCountsAction(): Promise<ActionResult<Record<string, number>>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      const map: Record<string, number> = {}
      for (const student of result.data.data) {
        for (const matricula of student.matriculas) {
          map[matricula.cursoId] = (map[matricula.cursoId] ?? 0) + 1
        }
      }
      return {
        data: map,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Falha ao carregar vínculos')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that updates a course via the backend API.
 */
export async function updateCursoAction(
  id: string,
  data: Partial<
    Pick<ApiCursoDTO, 'prazoIntegralizacaoSemestres' | 'prazoLimiteIntegralizacaoSemestres'>
  >,
): Promise<ActionResult<ApiCursoDTO>> {
  try {
    const result = await serverApi.put<ApiResponse<ApiCursoDTO>>(
      dynamicApiRoutes.cursoPorId(id),
      data,
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao atualizar curso')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
