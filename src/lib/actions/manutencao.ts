'use server'

import type { ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

// ---------------------------------------------------------------------------
// Tipos dos retornos da API de manutenção
// ---------------------------------------------------------------------------

export type ManutencaoFeedback = SistemaManutencaoFeedback

export interface SistemaManutencaoData {
  totalCursos: number
  totalEstagios: number
  totalEstudantes: number
  totalFrequencias: number
  totalMatriculas: number
}

/** Feedback exibido no dialog de resumo após o reset do sistema */
export interface SistemaManutencaoFeedback extends SistemaManutencaoData {
  message: string
  type: 'sistema'
}

// ---------------------------------------------------------------------------
// Server Actions
// ---------------------------------------------------------------------------

/**
 * Server Action that performs a full system reset via the backend API.
 * Apaga todos os dados operacionais em uma única transação no backend;
 * calendários, usuários, sessões e convites são preservados.
 */
export async function resetSistemaAction(): Promise<ActionResult<SistemaManutencaoData>> {
  try {
    const result = await serverApi.delete<ApiResponse<SistemaManutencaoData>>(
      apiRoutes.manutencaoSistema,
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
