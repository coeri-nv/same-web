'use server'

import type { ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

// ---------------------------------------------------------------------------
// Tipos dos retornos da API de manutenção
// ---------------------------------------------------------------------------

export interface CalendariosManutencaoData {
  totalDeletados: number
}

export interface CalendariosManutencaoFeedback extends CalendariosManutencaoData {
  message: string
  type: 'calendarios'
}

export interface CursoDeletadoDTO {
  id: string
  nome: string
}

export interface CursosManutencaoData {
  cursosDeletados: CursoDeletadoDTO[]
  totalCursosComMatriculas: number
  totalDeletados: number
}

/** Feedback unificado exibido no dialog de resumo após uma operação */
export interface CursosManutencaoFeedback extends CursosManutencaoData {
  message: string
  type: 'cursos'
}

export type ManutencaoFeedback =
  | CalendariosManutencaoFeedback
  | CursosManutencaoFeedback
  | SistemaManutencaoFeedback

export interface SistemaManutencaoData {
  totalCalendarios: number
  totalCursos: number
  totalEstagios: number
  totalEstudantes: number
  totalFrequencias: number
  totalMatriculas: number
}

export interface SistemaManutencaoFeedback extends SistemaManutencaoData {
  message: string
  type: 'sistema'
}

// ---------------------------------------------------------------------------
// Server Actions
// ---------------------------------------------------------------------------

/**
 * Server Action that deletes all calendar semesters via the backend API.
 */
export async function deleteAllCalendariosAction(): Promise<
  ActionResult<CalendariosManutencaoData>
> {
  try {
    const result = await serverApi.delete<ApiResponse<CalendariosManutencaoData>>(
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
export async function deleteAllCursosAction(): Promise<ActionResult<CursosManutencaoData>> {
  try {
    const result = await serverApi.delete<ApiResponse<CursosManutencaoData>>(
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
 * Server Action that performs a full system reset via the backend API.
 * Apaga todos os dados operacionais em uma única transação no backend;
 * usuários, sessões e convites são preservados. A senha do admin logado é
 * exigida pelo backend como confirmação de intenção (401/400 em caso de erro).
 */
export async function resetSistemaAction(
  senha: string,
): Promise<ActionResult<SistemaManutencaoData>> {
  try {
    const result = await serverApi.delete<ApiResponse<SistemaManutencaoData>>(
      apiRoutes.manutencaoSistema,
      { senha },
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao resetar o sistema')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
