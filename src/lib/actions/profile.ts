'use server'

import type { ApiResponse, ApiUsuarioDTO } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/** Troca a senha do usuário logado (exige a senha atual). */
export async function changePasswordAction(input: {
  novaSenha: string
  senhaAtual: string
}): Promise<ActionResult<null>> {
  try {
    const result = await serverApi.post<ApiResponse<null>>(apiRoutes.perfilSenha, input)

    if (result.ok) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao trocar senha')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Exclui a conta do usuário logado (exige a senha atual). */
export async function deleteAccountAction(senha: string): Promise<ActionResult<null>> {
  try {
    const result = await serverApi.delete<ApiResponse<null>>(apiRoutes.perfil, { senha })

    if (result.ok) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao excluir conta')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Busca os dados do usuário logado. */
export async function fetchProfileAction(): Promise<ActionResult<ApiUsuarioDTO>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiUsuarioDTO>>(apiRoutes.perfil, {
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

    return createErrorResult(result, 'Erro ao carregar perfil')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Atualiza nome e/ou e-mail do usuário logado. */
export async function updateProfileAction(input: {
  email?: string
  name?: string
}): Promise<ActionResult<ApiUsuarioDTO>> {
  try {
    const result = await serverApi.put<ApiResponse<ApiUsuarioDTO>>(apiRoutes.perfil, {
      email: input.email?.trim().toLowerCase() || undefined,
      name: input.name?.trim() || undefined,
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao atualizar perfil')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
