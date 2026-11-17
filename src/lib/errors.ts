/**
 * Pure error utility functions for converting, formatting, and handling errors.
 *
 * These functions are safe to import from both client and server code since
 * they do not use any server-only APIs or 'use server' directives.
 * No UI library imports — use {@link showApiErrorToast} from `@/lib/toast-errors`
 * when you need to display errors as toast notifications.
 */

import type { ApiError, ApiErrorCode, ApiErrorDetail, ApiResult } from '@/lib/api'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Maps internal error codes to user-friendly titles in Portuguese */
const ERROR_CODE_TITLES: Readonly<Record<ApiErrorCode, string>> = {
  BAD_REQUEST: 'Requisição Inválida',
  CALENDARIO_NOT_CREATED: 'Calendário Não Criado',
  CALENDARIO_NOT_DELETED: 'Calendário Não Excluído',
  CALENDARIO_NOT_FOUND: 'Calendário Não Encontrado',
  CALENDARIO_NOT_UPDATED: 'Calendário Não Atualizado',
  CONFLICT: 'Conflito',
  CURSO_HAS_MATRICULAS: 'Curso com Matrículas',
  CURSO_NOME_MATRIZ_CONFLICT: 'Conflito de Curso/Matriz',
  CURSO_NOT_CREATED: 'Curso Não Criado',
  CURSO_NOT_DELETED: 'Curso Não Excluído',
  CURSO_NOT_FOUND: 'Curso Não Encontrado',
  CURSO_NOT_UPDATED: 'Curso Não Atualizado',
  DATABASE_UNAVAILABLE: 'Banco de Dados Indisponível',
  EMAIL_ALREADY_EXISTS: 'E-mail já Cadastrado',
  ESTAGIO_CODIGO_EXTERNO_CONFLICT: 'Conflito de Estágio',
  ESTAGIO_NOT_CREATED: 'Estágio Não Criado',
  ESTAGIO_NOT_DELETED: 'Estágio Não Excluído',
  ESTAGIO_NOT_FOUND: 'Estágio Não Encontrado',
  ESTAGIO_NOT_UPDATED: 'Estágio Não Atualizado',
  ESTUDANTE_NOT_CREATED: 'Estudante Não Criado',
  ESTUDANTE_NOT_DELETED: 'Estudante Não Excluído',
  ESTUDANTE_NOT_FOUND: 'Estudante Não Encontrado',
  ESTUDANTE_NOT_UPDATED: 'Estudante Não Atualizado',
  FORBIDDEN: 'Acesso Negado',
  FREQUENCIA_MATRICULA_UC_CONFLICT: 'Conflito de Frequência',
  FREQUENCIA_NOT_FOUND: 'Frequência Não Encontrada',
  IMPORTACAO_ARQUIVO_CORROMPIDO: 'Arquivo Corrompido',
  IMPORTACAO_ARQUIVO_INVALIDO: 'Arquivo Inválido',
  IMPORTACAO_ARQUIVO_MUITO_GRANDE: 'Arquivo Muito Grande',
  IMPORTACAO_COLUNAS_INVALIDAS: 'Colunas Inválidas',
  IMPORTACAO_CONCORRENTE: 'Importação em Andamento',
  INTERNAL_ERROR: 'Erro Interno',
  MATRICULA_CODIGO_CONFLICT: 'Conflito de Matrícula',
  MATRICULA_NOT_CREATED: 'Matrícula Não Criada',
  MATRICULA_NOT_DELETED: 'Matrícula Não Excluída',
  MATRICULA_NOT_FOUND: 'Matrícula Não Encontrada',
  MATRICULA_NOT_UPDATED: 'Matrícula Não Atualizada',
  NOT_FOUND: 'Não Encontrado',
  RATE_LIMIT_EXCEEDED: 'Muitas Requisições',
  SEMESTRE_ALREADY_EXISTS: 'Semestre já Existe',
  SENHA_ATUAL_INCORRETA: 'Senha Atual Incorreta',
  SERVICE_UNAVAILABLE: 'Serviço Indisponível',
  UNAUTHORIZED: 'Não Autorizado',
  UNKNOWN: 'Erro',
  USUARIO_LAST_USER: 'Último Usuário',
  USUARIO_SELF_DELETE: 'Exclusão da Própria Conta',
  VALIDATION_ERROR: 'Erro de Validação',
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** User-friendly representation of an API error */
export interface FormattedApiError {
  /** The original error code */
  code: ApiErrorCode
  /** Field-level validation details (empty array when none) */
  details: ApiErrorDetail[]
  /** Human-readable error message from the API or fallback */
  message: string
  /** HTTP status code (0 for network errors) */
  statusCode: number
  /** Friendly title for the error code category (e.g., "Erro de Validação") */
  title: string
}

// ---------------------------------------------------------------------------
// Error Formatter
// ---------------------------------------------------------------------------

/**
 * Creates an error ActionResult from a thrown exception (catch block).
 *
 * Ensures network/timeout/parse errors are also returned as structured
 * ApiError objects instead of plain strings.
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
): { data: T; error: ApiError; errorMessage: string; success: false } {
  const apiError = toApiError(err)

  return {
    data: [] as unknown as T,
    error: apiError,
    errorMessage: apiError.statusCode === 0 ? fallbackMessage : apiError.message || fallbackMessage,
    success: false,
  }
}

// ---------------------------------------------------------------------------
// Error Converters
// ---------------------------------------------------------------------------

/**
 * Creates a consistent error ActionResult from an ApiResult that failed.
 *
 * Preserves:
 * - Structured error details (validation field errors) from the API
 * - HTTP status code
 * - Error code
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
): { data: T; error: ApiError; errorMessage: string; success: false } {
  return {
    data: [] as unknown as T,
    error: result.error ?? toApiError(null),
    errorMessage: result.error?.message ?? fallbackMessage,
    success: false,
  }
}

/**
 * Transforms an ApiError (or null/undefined) into a user-friendly format
 * with a localized title, message, and structured field-level details.
 *
 * This is a pure function — it does NOT show any UI. Use {@link showApiErrorToast}
 * from `@/lib/toast-errors` when you want to display the formatted error
 * as a toast notification.
 *
 * @example
 * ```ts
 * const { title, message, details } = formatApiError(error)
 * // title: "Erro de Validação"
 * // message: "Dados inválidos"
 * // details: [{ field: "cursoId", message: "Property 'cursoId' should be uuid", ... }]
 * ```
 */
export function formatApiError(
  error: ApiError | null | undefined,
  fallbackMessage = 'Ocorreu um erro inesperado.',
): FormattedApiError {
  const code = error?.code ?? 'UNKNOWN'
  const title = ERROR_CODE_TITLES[code] ?? ERROR_CODE_TITLES.UNKNOWN
  const message = error?.message || fallbackMessage
  const details = error?.details ?? []
  const statusCode = error?.statusCode ?? 0

  return { code, details, message, statusCode, title }
}

/**
 * Converts any error value into a structured ApiError with safe defaults.
 *
 * Handles three cases:
 * 1. Already an ApiError — reuses code, message, statusCode, details, fields
 * 2. A string — wrapped as UNKNOWN error
 * 3. An Error object — wrapped as UNKNOWN error with message
 *
 * All returned ApiError objects have guaranteed non-nullable fields:
 * `code`, `message`, `statusCode` (with safe defaults).
 */
export function toApiError(error: unknown): ApiError {
  if (!error) {
    return {
      code: 'UNKNOWN',
      message: 'Ocorreu um erro inesperado',
      statusCode: 0,
    }
  }

  // Already a structured ApiError (from parseApiError)
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    const partial = error as Partial<ApiError>
    return {
      code: partial.code ?? 'UNKNOWN',
      details: partial.details,
      fields: partial.fields,
      message: partial.message ?? 'Ocorreu um erro inesperado',
      rollback: partial.rollback,
      statusCode: partial.statusCode ?? 0,
    }
  }

  // String error
  if (typeof error === 'string') {
    return {
      code: 'UNKNOWN',
      message: error,
      statusCode: 0,
    }
  }

  // Error instance
  if (error instanceof Error) {
    return {
      code: 'UNKNOWN',
      message: error.message || 'Ocorreu um erro inesperado',
      statusCode: 0,
    }
  }

  // Fallback
  return {
    code: 'UNKNOWN',
    message: 'Ocorreu um erro inesperado',
    statusCode: 0,
  }
}
