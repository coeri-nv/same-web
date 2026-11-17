/**
 * Custom fetch wrapper for Next.js.
 *
 * Provides typed HTTP methods with built-in error handling, JSON parsing,
 * and support for Next.js fetch extensions (caching, revalidation, etc.).
 *
 * @example
 * ```ts
 * import { api } from '@/lib/api'
 *
 * // GET with default caching
 * const students = await api.get<Student[]>('/api/students')
 *
 * // GET with revalidation every 60 seconds
 * const courses = await api.get<Course[]>('/api/courses', { next: { revalidate: 60 } })
 *
 * // POST with body
 * const created = await api.post<Student>('/api/students', {
 *   body: { name: 'John' },
 * })
 *
 * // POST with no cache
 * const result = await api.post<Response>('/api/submit', {
 *   body: data,
 *   cache: 'no-store',
 * })
 * ```
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ApiError {
  code: ApiErrorCode
  /** Optional validation field errors from the server */
  details?: ApiErrorDetail[]
  /** Flat map of field → message for quick access (derived from details) */
  fields?: Record<string, string>
  /** Human-readable error description */
  message: string
  /** Whether the API performed a database rollback (fatal errors only) */
  rollback?: boolean
  /** HTTP status returned by the API */
  statusCode: number
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'CALENDARIO_NOT_CREATED'
  | 'CALENDARIO_NOT_DELETED'
  | 'CALENDARIO_NOT_FOUND'
  | 'CALENDARIO_NOT_UPDATED'
  | 'CONFLICT'
  | 'CURSO_HAS_MATRICULAS'
  | 'CURSO_NOME_MATRIZ_CONFLICT'
  | 'CURSO_NOT_CREATED'
  | 'CURSO_NOT_DELETED'
  | 'CURSO_NOT_FOUND'
  | 'CURSO_NOT_UPDATED'
  | 'DATABASE_UNAVAILABLE'
  | 'EMAIL_ALREADY_EXISTS'
  | 'ESTAGIO_CODIGO_EXTERNO_CONFLICT'
  | 'ESTAGIO_NOT_CREATED'
  | 'ESTAGIO_NOT_DELETED'
  | 'ESTAGIO_NOT_FOUND'
  | 'ESTAGIO_NOT_UPDATED'
  | 'ESTUDANTE_NOT_CREATED'
  | 'ESTUDANTE_NOT_DELETED'
  | 'ESTUDANTE_NOT_FOUND'
  | 'ESTUDANTE_NOT_UPDATED'
  | 'FORBIDDEN'
  | 'FREQUENCIA_MATRICULA_UC_CONFLICT'
  | 'FREQUENCIA_NOT_FOUND'
  | 'IMPORTACAO_ARQUIVO_CORROMPIDO'
  | 'IMPORTACAO_ARQUIVO_INVALIDO'
  | 'IMPORTACAO_ARQUIVO_MUITO_GRANDE'
  | 'IMPORTACAO_COLUNAS_INVALIDAS'
  | 'IMPORTACAO_CONCORRENTE'
  | 'INTERNAL_ERROR'
  | 'MATRICULA_CODIGO_CONFLICT'
  | 'MATRICULA_NOT_CREATED'
  | 'MATRICULA_NOT_DELETED'
  | 'MATRICULA_NOT_FOUND'
  | 'MATRICULA_NOT_UPDATED'
  | 'NOT_FOUND'
  | 'RATE_LIMIT_EXCEEDED'
  | 'SEMESTRE_ALREADY_EXISTS'
  | 'SENHA_ATUAL_INCORRETA'
  | 'SENHA_ATUAL_INCORRETA'
  | 'SERVICE_UNAVAILABLE'
  | 'UNAUTHORIZED'
  | 'UNKNOWN'
  | 'USUARIO_LAST_USER'
  | 'USUARIO_SELF_DELETE'
  | 'VALIDATION_ERROR'

export interface ApiErrorDetail {
  field: string
  message: string
  problem: string
  value: unknown
}

/**
 * Extended fetch options that include body shorthand and override the
 * automatically-set Content-Type / Accept headers when needed.
 */
export interface ApiOptions extends Omit<RequestInit, 'body'> {
  /**
   * Base URL override for this request.
   * Defaults to the global baseUrl or empty string (same-origin).
   */
  baseUrl?: string
  /** JSON-serializable body – will be JSON.stringify'd automatically */
  body?: unknown
}

export interface ApiResult<T> {
  data: null | T
  error: ApiError | null
  /** Whether the request succeeded (status 2xx) */
  ok: boolean
  /** HTTP status code */
  status: number
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DEFAULT_BASE_URL = ''

export function buildHeaders(options: ApiOptions): HeadersInit {
  const headers = new Headers(options.headers)

  // Automatically set JSON content-type if we have a body
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  // Accept JSON by default
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  return headers
}

export function buildRequestInit(method: string, options: ApiOptions): RequestInit {
  const { body, ...rest } = options

  return {
    ...rest,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    headers: buildHeaders(options),
    method,
  }
}

export function buildUrl(path: string, baseUrl?: string): string {
  const base = (baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${cleanPath}`
}

export function mapStatusToCode(status: number): ApiErrorCode {
  switch (status) {
    case 400:
      return 'BAD_REQUEST'
    case 401:
      return 'UNAUTHORIZED'
    case 403:
      return 'FORBIDDEN'
    case 404:
      return 'NOT_FOUND'
    case 409:
      return 'CONFLICT'
    case 413:
      return 'IMPORTACAO_ARQUIVO_MUITO_GRANDE'
    case 422:
      return 'VALIDATION_ERROR'
    case 503:
      return 'SERVICE_UNAVAILABLE'
    default:
      return status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN'
  }
}

export function mapStatusToMessage(status: number): string {
  const messages: Record<number, string> = {
    400: 'Requisição inválida',
    401: 'Não autorizado',
    403: 'Acesso proibido',
    404: 'Recurso não encontrado',
    409: 'Conflito ao processar a requisição',
    413: 'Arquivo excede o tamanho máximo permitido',
    422: 'Erro de validação',
    500: 'Erro interno do servidor',
    503: 'Serviço temporariamente indisponível',
  }
  return messages[status] ?? `Erro desconhecido (${status})`
}

export function parseApiError(status: number, body: unknown): ApiError {
  if (!body || typeof body !== 'object') {
    return {
      code: mapStatusToCode(status),
      message: String(body ?? mapStatusToMessage(status)),
      statusCode: status,
    }
  }

  const obj = body as Record<string, unknown>

  // The API wraps errors in: { error: { code, details, message, statusCode }, success: false }
  const rawError = obj.error as Record<string, unknown> | undefined

  if (rawError && typeof rawError === 'object') {
    const code = (rawError.code as string) ?? mapStatusToCode(status)
    const rawDetails = rawError.details
    let details: ApiErrorDetail[] | undefined
    let fields: Record<string, string> | undefined

    if (Array.isArray(rawDetails)) {
      details = rawDetails as ApiErrorDetail[]
      // Build a flat fields map for quick validation-error lookup
      fields = {}
      for (const d of details) {
        if (d.field && d.message) {
          fields[d.field] = d.message
        }
      }
    }

    return {
      code: code as ApiErrorCode,
      details,
      fields,
      message: (rawError.message as string) ?? mapStatusToMessage(status),
      statusCode: (rawError.statusCode as number) ?? status,
    }
  }

  // Fallback: try to extract message/code directly from the body
  if (typeof obj.message === 'string') {
    return {
      code: (obj.code as ApiErrorCode) ?? mapStatusToCode(status),
      fields: obj.fields as Record<string, string> | undefined,
      message: obj.message,
      statusCode: status,
    }
  }

  // Last resort: status-based fallback
  return {
    code: mapStatusToCode(status),
    message:
      typeof body === 'object' ? JSON.stringify(body) : String(body ?? mapStatusToMessage(status)),
    statusCode: status,
  }
}

// ---------------------------------------------------------------------------
// Core request function
// ---------------------------------------------------------------------------

async function request<T>(
  method: string,
  path: string,
  options: ApiOptions = {},
): Promise<ApiResult<T>> {
  try {
    const url = buildUrl(path, options.baseUrl)
    const init = buildRequestInit(method, options)

    const response = await fetch(url, init)

    // Try to parse JSON body – it's okay if it fails for empty responses
    let body: unknown = null
    const contentType = response.headers.get('content-type')
    if (contentType?.includes('application/json')) {
      body = await response.json()
    } else {
      const text = await response.text()
      if (text) {
        body = text
      }
    }

    if (!response.ok) {
      return {
        data: null,
        error: parseApiError(response.status, body),
        ok: false,
        status: response.status,
      }
    }

    return {
      data: body as T,
      error: null,
      ok: true,
      status: response.status,
    }
  } catch (err) {
    // Network errors, JSON parse failures, etc.
    const message =
      err instanceof TypeError
        ? 'Não foi possível conectar ao servidor. Verifique sua conexão de rede.'
        : err instanceof Error
          ? err.message
          : 'Ocorreu um erro inesperado'

    return {
      data: null,
      error: {
        code: 'UNKNOWN',
        message,
        statusCode: 0,
      },
      ok: false,
      status: 0,
    }
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const api = {
  delete<T = unknown>(path: string, options?: ApiOptions): Promise<ApiResult<T>> {
    return request<T>('DELETE', path, options)
  },

  get<T = unknown>(path: string, options?: ApiOptions): Promise<ApiResult<T>> {
    return request<T>('GET', path, options)
  },

  patch<T = unknown>(path: string, options?: ApiOptions): Promise<ApiResult<T>> {
    return request<T>('PATCH', path, options)
  },

  post<T = unknown>(path: string, options?: ApiOptions): Promise<ApiResult<T>> {
    return request<T>('POST', path, options)
  },

  put<T = unknown>(path: string, options?: ApiOptions): Promise<ApiResult<T>> {
    return request<T>('PUT', path, options)
  },

  /**
   * Low-level request for full control.
   * Useful when you need to stream responses or handle non-JSON payloads
   * (e.g., FormData, Blob, ReadableStream).
   *
   * Accepts a plain `RequestInit` instead of `ApiOptions`, so the body is
   * **not** automatically JSON-stringified.
   */
  raw(path: string, init?: RequestInit & { baseUrl?: string }): Promise<Response> {
    const { baseUrl, ...requestInit } = init ?? {}
    const url = buildUrl(path, baseUrl)
    return fetch(url, requestInit)
  },
}
