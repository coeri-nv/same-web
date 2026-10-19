/**
 * Server-only API client.
 *
 * Usa a env var privada `BACKEND_API_URL` como base URL para todas as
 * requisições. Este módulo só pode ser importado em Server Components,
 * Route Handlers e Server Actions — lança erro se importado de código client.
 *
 * Autenticação: o cookie de sessão do Better Auth vive no domínio do Next.js
 * (proxy em src/app/api/auth/[...all]) e é repassado ao backend aqui, via
 * header Cookie, para que o guard de autenticação aceite as chamadas.
 * Respostas 401 redirecionam para /login (sessão ausente/expirou), preservando
 * o destino original via Referer quando disponível.
 */
import 'server-only'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { api } from './api'
import { isAuthDisabled } from './auth-config'
import { buildLoginRedirectUrl, getCallbackUrlFromReferer } from './callback-url'
import { getSessionCookie } from './session-cookie'

const BASE_URL = process.env.BACKEND_API_URL ?? ''

/**
 * Monta o header Cookie com a sessão do usuário.
 * Chamadas server-to-server não enviam cookies automaticamente — o backend
 * só reconhece a sessão se receber o token no header Cookie. Repassa apenas
 * o cookie de sessão (evita vazar cookies de terceiros), preservando o nome
 * exato recebido (`better-auth.session_token` ou o prefixado `__Secure-`).
 */
async function buildAuthHeaders(): Promise<HeadersInit> {
  const cookieStore = await cookies()
  const sessionCookie = getSessionCookie(cookieStore)

  return sessionCookie ? { Cookie: `${sessionCookie.name}=${sessionCookie.value}` } : {}
}

/**
 * Redireciona para /login quando o backend responde 401 (sessão inválida ou
 * expirada), com ?expired=1 para a página exibir o aviso. Preserva o destino
 * atual via header Referer (mesma origem) como callbackUrl, para o usuário
 * voltar à mesma tela após o re-login. O redirect lança NEXT_REDIRECT,
 * tratado pelo Next.js — os catch blocks das server actions precisam repassar
 * esse erro (ver createCatchErrorResult em lib/actions/helpers.ts).
 *
 * Com `NEXT_PUBLIC_DISABLE_AUTH=true` não redireciona: o app roda sem sessão
 * e um 401 do backend vira erro estruturado tratado pela própria action.
 */
async function ensureAuthenticated(status: number): Promise<void> {
  if (isAuthDisabled()) return

  if (isUnauthorized(status)) {
    const headerStore = await headers()
    const callbackUrl = getCallbackUrlFromReferer(
      headerStore.get('referer'),
      headerStore.get('host'),
    )
    redirect(buildLoginRedirectUrl(callbackUrl))
  }
}

function isUnauthorized(status: number): boolean {
  return status === 401
}

function mergeHeaders(existing: HeadersInit | undefined, auth: HeadersInit): HeadersInit {
  const merged = new Headers(existing)
  const authHeaders = new Headers(auth)
  const cookie = authHeaders.get('cookie')
  if (cookie) {
    merged.set('cookie', cookie)
  }
  return merged
}

/**
 * Server-only wrapper around the generic `api` client that automatically
 * injects `BACKEND_API_URL` as the base URL and forwards the user session.
 *
 * @example
 * ```ts
 * import { serverApi } from '@/lib/api-server'
 * import { apiRoutes } from '@/config/api-routes'
 *
 * const { data } = await serverApi.get<ApiResponse<ApiEstudanteDTO>>(apiRoutes.estudante)
 * ```
 */
export const serverApi = {
  async delete<T = unknown>(path: string, body?: unknown) {
    const headers = mergeHeaders(undefined, await buildAuthHeaders())
    const result = await api.delete<T>(path, { baseUrl: BASE_URL, body, headers })
    await ensureAuthenticated(result.status)
    return result
  },

  async get<T = unknown>(path: string, options?: Omit<RequestInit, 'body' | 'method'>) {
    const headers = mergeHeaders(options?.headers, await buildAuthHeaders())
    const result = await api.get<T>(path, { ...options, baseUrl: BASE_URL, headers })
    await ensureAuthenticated(result.status)
    return result
  },

  async patch<T = unknown>(path: string, body?: unknown) {
    const headers = mergeHeaders(undefined, await buildAuthHeaders())
    const result = await api.patch<T>(path, { baseUrl: BASE_URL, body, headers })
    await ensureAuthenticated(result.status)
    return result
  },

  async post<T = unknown>(path: string, body?: unknown) {
    const headers = mergeHeaders(undefined, await buildAuthHeaders())
    const result = await api.post<T>(path, { baseUrl: BASE_URL, body, headers })
    await ensureAuthenticated(result.status)
    return result
  },

  async put<T = unknown>(path: string, body?: unknown) {
    const headers = mergeHeaders(undefined, await buildAuthHeaders())
    const result = await api.put<T>(path, { baseUrl: BASE_URL, body, headers })
    await ensureAuthenticated(result.status)
    return result
  },

  /**
   * Low-level request. Accepts a plain `RequestInit` so you can pass
   * FormData, Blob, etc. without JSON-stringification.
   */
  async raw(path: string, init?: RequestInit) {
    const headers = mergeHeaders(init?.headers, await buildAuthHeaders())
    const response = await api.raw(path, { ...init, baseUrl: BASE_URL, headers })
    await ensureAuthenticated(response.status)
    return response
  },
}
