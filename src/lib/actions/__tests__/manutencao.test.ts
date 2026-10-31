import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiError, ApiResult } from '@/lib/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import {
  deleteAllCalendariosAction,
  deleteAllCursosAction,
  resetSistemaAction,
} from '../manutencao'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

// The real module imports 'server-only', which throws outside a server context
vi.mock('@/lib/api-server', () => ({
  serverApi: {
    delete: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    raw: vi.fn(),
  },
}))

const deleteMock = vi.mocked(serverApi.delete)

function mockErrorResult(
  status: number,
  code: ApiError['code'],
  message: string,
): ApiResult<never> {
  return { data: null, error: { code, message, statusCode: status }, ok: false, status }
}

function mockOkResult<T>(data: T, status = 200): ApiResult<T> {
  return { data, error: null, ok: true, status }
}

beforeEach(() => {
  vi.clearAllMocks()
})

// =========================================================================
// deleteAllCalendariosAction()
// =========================================================================
describe('deleteAllCalendariosAction', () => {
  it('should return the deleted count', async () => {
    deleteMock.mockResolvedValue(
      mockOkResult({ data: { totalDeletados: 5 }, message: 'ok', success: true }),
    )

    const result = await deleteAllCalendariosAction()

    expect(result.success).toBe(true)
    expect(result.data).toEqual({ totalDeletados: 5 })
    expect(deleteMock).toHaveBeenCalledWith(apiRoutes.manutencaoCalendarios)
  })

  it('should return an error when the API fails', async () => {
    deleteMock.mockResolvedValue(
      mockErrorResult(503, 'SERVICE_UNAVAILABLE', 'Serviço indisponível'),
    )

    const result = await deleteAllCalendariosAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.errorMessage).toBe('Serviço indisponível')
  })

  it('should return a friendly message on network errors', async () => {
    deleteMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await deleteAllCalendariosAction()

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// deleteAllCursosAction()
// =========================================================================
describe('deleteAllCursosAction', () => {
  const data = {
    cursosDeletados: [{ id: 'curso-1', nome: 'TADS' }],
    totalCursosComMatriculas: 2,
    totalDeletados: 1,
  }

  it('should return the deleted courses summary', async () => {
    deleteMock.mockResolvedValue(mockOkResult({ data, message: 'ok', success: true }))

    const result = await deleteAllCursosAction()

    expect(result.success).toBe(true)
    expect(result.data).toEqual(data)
    expect(deleteMock).toHaveBeenCalledWith(apiRoutes.manutencaoCursos)
  })

  it('should return an error when the API fails', async () => {
    deleteMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await deleteAllCursosAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    deleteMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await deleteAllCursosAction()

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// resetSistemaAction()
// =========================================================================
describe('resetSistemaAction', () => {
  const data = {
    totalCalendarios: 8,
    totalCursos: 12,
    totalEstagios: 200,
    totalEstudantes: 30,
    totalFrequencias: 90,
    totalMatriculas: 45,
  }

  it('should return the totals per entity', async () => {
    deleteMock.mockResolvedValue(mockOkResult({ data, message: 'ok', success: true }))

    const result = await resetSistemaAction('senha-forte-123')

    expect(result.success).toBe(true)
    expect(result.data).toEqual(data)
    expect(deleteMock).toHaveBeenCalledWith(apiRoutes.manutencaoSistema, {
      senha: 'senha-forte-123',
    })
  })

  it('should return an error when the API fails with 503 (operação concorrente)', async () => {
    deleteMock.mockResolvedValue(
      mockErrorResult(503, 'SERVICE_UNAVAILABLE', 'Operação pesada em andamento'),
    )

    const result = await resetSistemaAction('senha-forte-123')

    expect(result.success).toBe(false)
    expect(result.error?.statusCode).toBe(503)
    expect(result.errorMessage).toBe('Operação pesada em andamento')
  })

  it('should return an error when the API fails (senha incorreta)', async () => {
    deleteMock.mockResolvedValue(
      mockErrorResult(400, 'SENHA_ATUAL_INCORRETA', 'Senha atual incorreta'),
    )

    const result = await resetSistemaAction('senha-errada')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SENHA_ATUAL_INCORRETA')
    expect(result.errorMessage).toBe('Senha atual incorreta')
  })

  it('should return an error when the API fails', async () => {
    deleteMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await resetSistemaAction('senha-forte-123')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    deleteMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await resetSistemaAction('senha-forte-123')

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})
