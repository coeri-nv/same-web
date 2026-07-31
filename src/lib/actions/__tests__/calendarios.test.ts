import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiError, ApiResult } from '@/lib/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import {
  createCalendarioAction,
  deleteCalendarioAction,
  fetchCalendariosAction,
  updateCalendarioAction,
} from '../calendarios'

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
const getMock = vi.mocked(serverApi.get)
const postMock = vi.mocked(serverApi.post)
const putMock = vi.mocked(serverApi.put)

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

const apiCalendario = {
  createdAt: '2024-01-01',
  dataFim: '2024-12-20',
  dataInicio: '2024-02-01',
  id: 'cal-1',
  semestre: '2024.1',
  updatedAt: '2024-01-01',
}

const calendarioSemestre = {
  data_fim: '2024-12-20',
  data_inicio: '2024-02-01',
  id: 'cal-1',
  nome: '2024.1',
}

beforeEach(() => {
  vi.clearAllMocks()
})

// =========================================================================
// createCalendarioAction()
// =========================================================================
describe('createCalendarioAction', () => {
  const data = { data_fim: '2024-12-20', data_inicio: '2024-02-01', nome: '2024.1' }

  it('should create a semester and map the response', async () => {
    postMock.mockResolvedValue(mockOkResult({ data: apiCalendario, message: 'ok', success: true }))

    const result = await createCalendarioAction(data)

    expect(result.success).toBe(true)
    expect(result.data).toEqual(calendarioSemestre)
    expect(result.error).toBeNull()
    expect(postMock).toHaveBeenCalledWith(apiRoutes.calendarios, {
      dataFim: '2024-12-20',
      dataInicio: '2024-02-01',
      semestre: '2024.1',
    })
  })

  it('should return an error when the API fails', async () => {
    postMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await createCalendarioAction(data)

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    postMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await createCalendarioAction(data)

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// deleteCalendarioAction()
// =========================================================================
describe('deleteCalendarioAction', () => {
  it('should delete the semester', async () => {
    deleteMock.mockResolvedValue(mockOkResult(null, 204))

    const result = await deleteCalendarioAction('cal-1')

    expect(result.success).toBe(true)
    expect(result.data).toBeNull()
    expect(deleteMock).toHaveBeenCalledWith(dynamicApiRoutes.calendariosPorId('cal-1'))
  })

  it('should return an error when the API fails', async () => {
    deleteMock.mockResolvedValue(
      mockErrorResult(404, 'CALENDARIO_NOT_FOUND', 'Semestre não encontrado'),
    )

    const result = await deleteCalendarioAction('cal-1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('CALENDARIO_NOT_FOUND')
    expect(result.errorMessage).toBe('Semestre não encontrado')
  })

  it('should return a friendly message on network errors', async () => {
    deleteMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await deleteCalendarioAction('cal-1')

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// fetchCalendariosAction()
// =========================================================================
describe('fetchCalendariosAction', () => {
  it('should fetch and map all semesters', async () => {
    getMock.mockResolvedValue(mockOkResult({ data: [apiCalendario], message: 'ok', success: true }))

    const result = await fetchCalendariosAction()

    expect(result.success).toBe(true)
    expect(result.data).toEqual([calendarioSemestre])
    expect(getMock).toHaveBeenCalledWith(apiRoutes.calendarios, { cache: 'no-store' })
  })

  it('should return an error when the API fails', async () => {
    getMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchCalendariosAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchCalendariosAction()

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// updateCalendarioAction()
// =========================================================================
describe('updateCalendarioAction', () => {
  const data = {
    data_fim: '2024-12-21',
    data_inicio: '2024-02-02',
    id: 'cal-1',
    nome: '2024.1',
  }
  const updatedApiCalendario = {
    createdAt: '2024-01-01',
    dataFim: '2024-12-21',
    dataInicio: '2024-02-02',
    id: 'cal-1',
    semestre: '2024.1',
    updatedAt: '2024-01-01',
  }

  it('should update the semester and map the response', async () => {
    putMock.mockResolvedValue(
      mockOkResult({ data: updatedApiCalendario, message: 'ok', success: true }),
    )

    const result = await updateCalendarioAction('cal-1', data)

    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      data_fim: '2024-12-21',
      data_inicio: '2024-02-02',
      id: 'cal-1',
      nome: '2024.1',
    })
    expect(putMock).toHaveBeenCalledWith(dynamicApiRoutes.calendariosPorId('cal-1'), {
      dataFim: '2024-12-21',
      dataInicio: '2024-02-02',
      semestre: '2024.1',
    })
  })

  it('should return an error when the API fails', async () => {
    putMock.mockResolvedValue(
      mockErrorResult(404, 'CALENDARIO_NOT_FOUND', 'Semestre não encontrado'),
    )

    const result = await updateCalendarioAction('cal-1', data)

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('CALENDARIO_NOT_FOUND')
    expect(result.errorMessage).toBe('Semestre não encontrado')
  })

  it('should return a friendly message on network errors', async () => {
    putMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await updateCalendarioAction('cal-1', data)

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})
