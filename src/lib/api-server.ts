/**
 * Server-only API client.
 *
 * Uses the private env var `BACKEND_API_URL` as the base URL for all requests.
 * This module is only importable in Server Components, Route Handlers,
 * and Server Actions — it will throw if imported from client code.
 */
import 'server-only'

import { api } from './api'

const BASE_URL = process.env.BACKEND_API_URL ?? ''

/**
 * Server-only wrapper around the generic `api` client that automatically
 * injects `BACKEND_API_URL` as the base URL.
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
  delete<T = unknown>(path: string) {
    return api.delete<T>(path, { baseUrl: BASE_URL })
  },

  get<T = unknown>(path: string, options?: Omit<RequestInit, 'body' | 'method'>) {
    return api.get<T>(path, { ...options, baseUrl: BASE_URL })
  },

  patch<T = unknown>(path: string, body?: unknown) {
    return api.patch<T>(path, { baseUrl: BASE_URL, body })
  },

  post<T = unknown>(path: string, body?: unknown) {
    return api.post<T>(path, { baseUrl: BASE_URL, body })
  },

  put<T = unknown>(path: string, body?: unknown) {
    return api.put<T>(path, { baseUrl: BASE_URL, body })
  },

  /**
   * Low-level request. Accepts a plain `RequestInit` so you can pass
   * FormData, Blob, etc. without JSON-stringification.
   */
  raw(path: string, init?: RequestInit) {
    return api.raw(path, { ...init, baseUrl: BASE_URL })
  },
}
