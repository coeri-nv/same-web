'use server'

import type { CalendarioSemestre } from '@/types'
import type { ApiCalendarioDTO, ApiResponse } from '@/types/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Server Action that creates a new semester via the backend API.
 */
export async function createCalendarioAction(
  data: Omit<CalendarioSemestre, 'id'>,
): Promise<ActionResult<CalendarioSemestre>> {
  try {
    const result = await serverApi.post<ApiResponse<ApiCalendarioDTO>>(
      apiRoutes.calendarios,
      toApiCalendario(data),
    )

    if (result.ok && result.data) {
      return {
        data: toCalendarioSemestre(result.data.data),
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao criar semestre')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that deletes a semester via the backend API.
 */
export async function deleteCalendarioAction(id: string): Promise<ActionResult<null>> {
  try {
    const result = await serverApi.delete<ApiResponse<null>>(dynamicApiRoutes.calendariosPorId(id))

    if (result.ok) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao excluir semestre')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that fetches all semesters from the backend API.
 */
export async function fetchCalendariosAction(): Promise<ActionResult<CalendarioSemestre[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiCalendarioDTO[]>>(apiRoutes.calendarios, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data.map(toCalendarioSemestre),
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao carregar calendários')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that updates a semester via the backend API.
 */
export async function updateCalendarioAction(
  id: string,
  data: CalendarioSemestre,
): Promise<ActionResult<CalendarioSemestre>> {
  try {
    const result = await serverApi.put<ApiResponse<ApiCalendarioDTO>>(
      dynamicApiRoutes.calendariosPorId(id),
      toApiCalendario(data),
    )

    if (result.ok && result.data) {
      return {
        data: toCalendarioSemestre(result.data.data),
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao atualizar semestre')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Map display-format calendar to the API format for create/update */
function toApiCalendario(data: Omit<CalendarioSemestre, 'id'>): {
  dataFim: string
  dataInicio: string
  semestre: string
} {
  return {
    dataFim: data.data_fim,
    dataInicio: data.data_inicio,
    semestre: data.nome,
  }
}

/** Map API-format calendar to the display format used by the UI */
function toCalendarioSemestre(api: ApiCalendarioDTO): CalendarioSemestre {
  return {
    data_fim: api.dataFim,
    data_inicio: api.dataInicio,
    id: api.id,
    nome: api.semestre,
  }
}
