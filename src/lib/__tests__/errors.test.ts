import { describe, expect, it } from 'vitest'

import type { ApiError } from '@/lib/api'

import { createCatchErrorResult, createErrorResult, formatApiError, toApiError } from '../errors'

// ---------------------------------------------------------------------------
// toApiError()
// ---------------------------------------------------------------------------
describe('toApiError', () => {
  it('should return UNKNOWN with fallback for null', () => {
    const result = toApiError(null)
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Ocorreu um erro inesperado')
    expect(result.statusCode).toBe(0)
  })

  it('should return UNKNOWN with fallback for undefined', () => {
    const result = toApiError(undefined)
    expect(result.code).toBe('UNKNOWN')
    expect(result.statusCode).toBe(0)
  })

  it('should wrap a string as UNKNOWN error', () => {
    const result = toApiError('Falha na conexão')
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Falha na conexão')
    expect(result.statusCode).toBe(0)
  })

  it('should wrap an Error instance', () => {
    const result = toApiError(new Error('Algo quebrou'))
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Algo quebrou')
    expect(result.statusCode).toBe(0)
  })

  it('should preserve existing ApiError structure', () => {
    const input: ApiError = {
      code: 'VALIDATION_ERROR',
      details: [{ field: 'nome', message: 'Campo obrigatório', problem: 'required', value: '' }],
      message: 'Dados inválidos',
      statusCode: 422,
    }
    const result = toApiError(input)
    expect(result.code).toBe('VALIDATION_ERROR')
    expect(result.message).toBe('Dados inválidos')
    expect(result.statusCode).toBe(422)
    expect(result.details).toHaveLength(1)
    expect(result.details?.[0]?.field).toBe('nome')
  })

  it('should treat partial object without message as UNKNOWN', () => {
    // A função checa se 'code' E 'message' existem — objeto { code } sem message
    // cai no fallback de objeto aleatório
    const result = toApiError({ code: 'FORBIDDEN' })
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Ocorreu um erro inesperado')
    expect(result.statusCode).toBe(0)
  })

  it('should handle random objects with safe defaults', () => {
    const result = toApiError({ foo: 'bar' })
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Ocorreu um erro inesperado')
    expect(result.statusCode).toBe(0)
  })

  it('should preserve details, fields and rollback from an ApiError', () => {
    const input: ApiError = {
      code: 'VALIDATION_ERROR',
      details: [{ field: 'nome', message: 'obrigatório', problem: 'required', value: '' }],
      fields: { nome: 'obrigatório' },
      message: 'Inválido',
      rollback: true,
      statusCode: 422,
    }
    const result = toApiError(input)
    expect(result.code).toBe('VALIDATION_ERROR')
    expect(result.details).toEqual(input.details)
    expect(result.fields).toEqual({ nome: 'obrigatório' })
    expect(result.rollback).toBe(true)
    expect(result.statusCode).toBe(422)
  })

  it('should fall back to the generic message for an Error without message', () => {
    const result = toApiError(new Error(''))
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Ocorreu um erro inesperado')
    expect(result.statusCode).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// formatApiError()
// ---------------------------------------------------------------------------
describe('formatApiError', () => {
  it('should return UNKNOWN title for null error', () => {
    const result = formatApiError(null)
    expect(result.title).toBe('Erro')
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Ocorreu um erro inesperado.')
    expect(result.statusCode).toBe(0)
  })

  it('should return localized title for known error codes', () => {
    const error: ApiError = {
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos',
      statusCode: 422,
    }
    const result = formatApiError(error)
    expect(result.title).toBe('Erro de Validação')
    expect(result.message).toBe('Dados inválidos')
    expect(result.statusCode).toBe(422)
  })

  it('should use fallback message when error has no message', () => {
    const error: ApiError = { code: 'NOT_FOUND', message: '', statusCode: 404 }
    const result = formatApiError(error, 'Curso não encontrado')
    expect(result.title).toBe('Não Encontrado')
    expect(result.message).toBe('Curso não encontrado')
  })

  it('should flatten field details', () => {
    const error: ApiError = {
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'nome', message: 'Nome é obrigatório', problem: 'required', value: '' },
        { field: 'email', message: 'E-mail inválido', problem: 'format', value: 'invalido' },
      ],
      message: 'Erro de validação',
      statusCode: 422,
    }
    const result = formatApiError(error)
    expect(result.details).toHaveLength(2)
    expect(result.details[0].field).toBe('nome')
    expect(result.details[1].field).toBe('email')
  })

  it('should preserve status code in formatted error', () => {
    const error: ApiError = {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Muitas requisições',
      statusCode: 429,
    }
    const result = formatApiError(error)
    expect(result.statusCode).toBe(429)
    expect(result.title).toBe('Muitas Requisições')
  })

  it('should map FREQUENCIA_NOT_FOUND to a localized title', () => {
    const error: ApiError = {
      code: 'FREQUENCIA_NOT_FOUND',
      message: 'Frequência não encontrada',
      statusCode: 404,
    }
    const result = formatApiError(error)
    expect(result.title).toBe('Frequência Não Encontrada')
  })

  it('should map IMPORTACAO_ARQUIVO_MUITO_GRANDE to a localized title', () => {
    const error: ApiError = {
      code: 'IMPORTACAO_ARQUIVO_MUITO_GRANDE',
      message: 'Arquivo excede o tamanho máximo permitido',
      statusCode: 413,
    }
    const result = formatApiError(error)
    expect(result.title).toBe('Arquivo Muito Grande')
  })
})

// ---------------------------------------------------------------------------
// createErrorResult()
// ---------------------------------------------------------------------------
describe('createErrorResult', () => {
  it('should create a structured error result from a failed ApiResult', () => {
    const apiResult = {
      data: null,
      error: { code: 'NOT_FOUND' as const, message: 'Não encontrado', statusCode: 404 },
      ok: false,
      status: 404,
    }
    const result = createErrorResult<unknown[]>(apiResult, 'Falha ao carregar')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('NOT_FOUND')
    expect(result.errorMessage).toBe('Não encontrado')
  })

  it('should use fallback message when error has no message', () => {
    const apiResult = {
      data: null,
      error: null as unknown as ApiError,
      ok: false,
      status: 500,
    }
    const result = createErrorResult<unknown[]>(apiResult, 'Erro interno')
    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro interno')
    expect(result.error.code).toBe('UNKNOWN')
  })
})

// ---------------------------------------------------------------------------
// createCatchErrorResult()
// ---------------------------------------------------------------------------
describe('createCatchErrorResult', () => {
  it('should handle string errors from catch blocks with default fallback', () => {
    // Sem fallback explícito, usa 'Erro de conexão com o servidor'
    const result = createCatchErrorResult<unknown[]>('Erro de conexão')
    expect(result.success).toBe(false)
    expect(result.error.code).toBe('UNKNOWN')
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })

  it('should use fallback for network errors (statusCode 0)', () => {
    const result = createCatchErrorResult<unknown[]>(null, 'Falha de rede')
    expect(result.success).toBe(false)
    expect(result.error.statusCode).toBe(0)
    expect(result.errorMessage).toBe('Falha de rede')
  })

  it('should keep the API error message when statusCode is not 0', () => {
    const apiError: ApiError = {
      code: 'NOT_FOUND',
      message: 'Curso não encontrado',
      statusCode: 404,
    }
    const result = createCatchErrorResult<unknown[]>(apiError, 'Falha ao carregar')
    expect(result.success).toBe(false)
    expect(result.error.statusCode).toBe(404)
    expect(result.errorMessage).toBe('Curso não encontrado')
  })
})
