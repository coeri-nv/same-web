'use server'

import type {
  ApiConviteCriadoDTO,
  ApiConviteDTO,
  ApiConvitePendenteDTO,
  ApiResponse,
  ApiUsuarioDTO,
} from '@/types/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Verifica se há convite pendente para o e-mail (rota pública).
 * Usada na tela de login para avisar que o acesso depende do link do convite.
 */
export async function checkPendingInviteAction(
  email: string,
): Promise<ActionResult<ApiConvitePendenteDTO | null>> {
  try {
    const query = new URLSearchParams({ email })
    const result = await serverApi.get<ApiResponse<ApiConvitePendenteDTO | null>>(
      `${apiRoutes.convitesPendente}?${query.toString()}`,
      { cache: 'no-store' },
    )

    if (result.ok) {
      return {
        data: result.data?.data ?? null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    // 404 (sem convite pendente) é silencioso — apenas não mostra o aviso
    if (result.status === 404) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao verificar convite')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Cria um convite de acesso (admin). Retorna o token para montar o link. */
export async function createInviteAction(input: {
  email: string
  nome?: string
}): Promise<ActionResult<ApiConviteCriadoDTO>> {
  try {
    const result = await serverApi.post<ApiResponse<ApiConviteCriadoDTO>>(apiRoutes.convites, {
      email: input.email.trim().toLowerCase(),
      nome: input.nome?.trim() || undefined,
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao criar convite')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Exclui um usuário (admin). Exige a senha atual do admin logado. */
export async function deleteUserAction(id: string, senha: string): Promise<ActionResult<null>> {
  try {
    const result = await serverApi.delete(dynamicApiRoutes.usuarioPorId(id), { senha })

    if (result.ok) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao excluir usuário')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Lista os convites criados (admin). */
export async function fetchInvitesAction(): Promise<ActionResult<ApiConviteDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiConviteDTO[]>>(apiRoutes.convites, {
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

    return createErrorResult(result, 'Erro ao carregar convites')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Lista todos os usuários do sistema (admin). */
export async function fetchUsersAction(): Promise<ActionResult<ApiUsuarioDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiUsuarioDTO[]>>(apiRoutes.usuarios, {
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

    return createErrorResult(result, 'Erro ao carregar usuários')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Reenvia um convite pendente (admin) — rotaciona o token e devolve o novo. */
export async function resendInviteAction(id: string): Promise<ActionResult<ApiConviteCriadoDTO>> {
  try {
    const result = await serverApi.post<ApiResponse<ApiConviteCriadoDTO>>(
      dynamicApiRoutes.conviteReenviarPorId(id),
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao reenviar convite')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/** Revoga um convite (pendente, utilizado ou expirado) (admin). */
export async function revokeInviteAction(id: string): Promise<ActionResult<null>> {
  try {
    const result = await serverApi.delete(dynamicApiRoutes.convitePorId(id))

    if (result.ok) {
      return {
        data: null,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao revogar convite')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}
