import type { ApiResult } from '@/lib/api'

import { createCatchErrorResult as createCatchError, toApiError } from '@/lib/errors'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Standard shape returned by Server Actions.
 * Use this interface in all server actions for consistency.
 */
export interface ActionResult<T> {
  data: T
  /** Structured API error (with details, fields, code, statusCode) */
  error: ApiResult<unknown>['error']
  /** Human-readable error message for quick display (null on success) */
  errorMessage: null | string
  success: boolean
}

// ---------------------------------------------------------------------------
// Server Action Helpers
// ---------------------------------------------------------------------------

/**
 * Creates an error ActionResult from a thrown exception (catch block).
 *
 * Ensures network/timeout/parse errors are also returned as structured
 * ApiError objects instead of plain strings.
 *
 * Redirects (NEXT_REDIRECT, ex.: sessão expirada → /login) são repassados,
 * não convertidos em erro.
 *
 * @example
 * ```ts
 * try { ... }
 * catch (err) {
 *   return createCatchErrorResult(err, 'Erro de conexão')
 * }
 * ```
 */
export function createCatchErrorResult<T>(
  err: unknown,
  fallbackMessage = 'Erro de conexão com o servidor',
): ActionResult<T> {
  if (isNextRedirect(err)) {
    throw err
  }
  return createCatchError(err, fallbackMessage) as ActionResult<T>
}

/**
 * Creates a consistent error ActionResult from an ApiResult that failed.
 *
 * Preserves:
 * - Structured error details (validation field errors) from the API
 * - HTTP status code
 * - Error code
 *
 * When `statusCode` is 0 (network error), the fallback message is used
 * instead of the raw error message (e.g., "fetch failed").
 *
 * @example
 * ```ts
 * const result = await serverApi.get<ApiResponse<T>>('/path')
 * if (!result.ok) return createErrorResult(result, 'Falha ao carregar dados')
 * ```
 */
export function createErrorResult<T>(
  result: ApiResult<unknown>,
  fallbackMessage: string,
): ActionResult<T> {
  const isNetworkError = result.status === 0

  return {
    data: [] as unknown as T,
    error: result.error ?? toApiError(null),
    errorMessage: isNetworkError ? fallbackMessage : (result.error?.message ?? fallbackMessage),
    success: false,
  }
}

/**
 * Detecta o erro de redirect do Next.js (lançado por redirect() de
 * next/navigation). Ele NÃO deve ser convertido em ActionResult de erro —
 * deve ser repassado para que o Next.js complete o redirect.
 */
function isNextRedirect(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false
  const digest = (err as { digest?: unknown }).digest
  return typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')
}

// Re-export toApiError for convenience
export { toApiError }
