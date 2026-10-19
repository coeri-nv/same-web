'use server'

import type { ApiConviteAceitoDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Finaliza o cadastro do convidado (rota pública — não exige sessão).
 * Retorna o e-mail/nome criados para o frontend fazer o login automático.
 */
export async function acceptInviteAction(input: {
  nome: string
  password: string
  token: string
}): Promise<ActionResult<ApiConviteAceitoDTO>> {
  try {
    const result = await serverApi.post<ApiResponse<ApiConviteAceitoDTO>>(
      apiRoutes.convitesAceitar,
      input,
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Não foi possível concluir o cadastro')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
