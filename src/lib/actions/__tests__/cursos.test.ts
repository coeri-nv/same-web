import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiError, ApiResult } from '@/lib/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'

import {
  deleteCursoAction,
  fetchCursosAction,
  fetchEnrollmentCountsAction,
  updateCursoAction,
} from '../cursos'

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

const curso = {
  createdAt: '2024-01-01',
  id: 'curso-1',
  matrizVinculo: 4,
  nome: 'TADS',
  prazoIntegralizacaoSemestres: 8,
  prazoLimiteIntegralizacaoSemestres: 12,
  updatedAt: '2024-01-01',
}

beforeEach(() => {
  vi.clearAllMocks()
})

// =========================================================================
// deleteCursoAction()
// =========================================================================
describe('deleteCursoAction', () => {
  it('should delete the course', async () => {
    deleteMock.mockResolvedValue(mockOkResult(null, 204))

    const result = await deleteCursoAction('curso-1')

    expect(result.success).toBe(true)
    expect(result.data).toBeNull()
    expect(deleteMock).toHaveBeenCalledWith(dynamicApiRoutes.cursoPorId('curso-1'))
  })

  it('should return an error when the API fails', async () => {
    deleteMock.mockResolvedValue(
      mockErrorResult(409, 'CURSO_HAS_MATRICULAS', 'Curso possui matrículas'),
    )

    const result = await deleteCursoAction('curso-1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('CURSO_HAS_MATRICULAS')
    expect(result.errorMessage).toBe('Curso possui matrículas')
  })

  it('should return a friendly message on network errors', async () => {
    deleteMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await deleteCursoAction('curso-1')

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// fetchCursosAction()
// =========================================================================
describe('fetchCursosAction', () => {
  it('should fetch all courses', async () => {
    getMock.mockResolvedValue(mockOkResult({ data: [curso], message: 'ok', success: true }))

    const result = await fetchCursosAction()

    expect(result.success).toBe(true)
    expect(result.data).toEqual([curso])
    expect(getMock).toHaveBeenCalledWith(apiRoutes.curso, { cache: 'no-store' })
  })

  it('should return an error when the API fails', async () => {
    getMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchCursosAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchCursosAction()

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// fetchEnrollmentCountsAction()
// =========================================================================
describe('fetchEnrollmentCountsAction', () => {
  const students = [
    {
      id: 's1',
      matriculas: [{ cursoId: 'c1' }, { cursoId: 'c2' }],
    },
    {
      id: 's2',
      matriculas: [{ cursoId: 'c1' }],
    },
    {
      id: 's3',
      matriculas: [],
    },
  ]

  it('should count enrollments per course', async () => {
    getMock.mockResolvedValue(mockOkResult({ data: students, message: 'ok', success: true }))

    const result = await fetchEnrollmentCountsAction()

    expect(result.success).toBe(true)
    expect(result.data).toEqual({ c1: 2, c2: 1 })
    expect(getMock).toHaveBeenCalledWith(apiRoutes.estudante, { cache: 'no-store' })
  })

  it('should return an error when the API fails', async () => {
    getMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchEnrollmentCountsAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchEnrollmentCountsAction()

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// updateCursoAction()
// =========================================================================
describe('updateCursoAction', () => {
  const data = {
    prazoIntegralizacaoSemestres: 10,
    prazoLimiteIntegralizacaoSemestres: 14,
  }
  const updatedCurso = {
    ...curso,
    prazoIntegralizacaoSemestres: 10,
    prazoLimiteIntegralizacaoSemestres: 14,
  }

  it('should update the course', async () => {
    putMock.mockResolvedValue(mockOkResult({ data: updatedCurso, message: 'ok', success: true }))

    const result = await updateCursoAction('curso-1', data)

    expect(result.success).toBe(true)
    expect(result.data).toEqual(updatedCurso)
    expect(putMock).toHaveBeenCalledWith(dynamicApiRoutes.cursoPorId('curso-1'), data)
  })

  it('should return an error when the API fails', async () => {
    putMock.mockResolvedValue(mockErrorResult(404, 'CURSO_NOT_FOUND', 'Curso não encontrado'))

    const result = await updateCursoAction('curso-1', data)

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('CURSO_NOT_FOUND')
    expect(result.errorMessage).toBe('Curso não encontrado')
  })

  it('should return a friendly message on network errors', async () => {
    putMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await updateCursoAction('curso-1', data)

    expect(result.success).toBe(false)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})
