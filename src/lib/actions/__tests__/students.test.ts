import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiError, ApiResult } from '@/lib/api'
import type * as ImportUtils from '@/lib/import-utils'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { validateFileColumns } from '@/lib/import-utils'

import { fetchStudentByIdAction, fetchStudentsAction, importMatriculasAction } from '../students'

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

// Keep the real parseResponseError; mock only the column validation
vi.mock('@/lib/import-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof ImportUtils>()
  return {
    ...actual,
    validateFileColumns: vi.fn(),
  }
})

const getMock = vi.mocked(serverApi.get)
const rawMock = vi.mocked(serverApi.raw)
const validateColumnsMock = vi.mocked(validateFileColumns)

function createFormDataWithFile(): FormData {
  const formData = new FormData()
  formData.append('file', new File(['conteudo'], 'matriculas.xlsx'))
  return formData
}

function createMockResponse(
  status: number,
  body: unknown,
  contentType = 'application/json',
): Response {
  return {
    headers: {
      get: (_key: string) => contentType,
    },
    json: () => Promise.resolve(body),
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
  } as unknown as Response
}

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
// importMatriculasAction()
// =========================================================================
describe('importMatriculasAction', () => {
  it('should return BAD_REQUEST when no file is sent', async () => {
    const result = await importMatriculasAction(new FormData())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('BAD_REQUEST')
    expect(result.error?.statusCode).toBe(400)
    expect(result.errorMessage).toBe('Nenhum arquivo enviado')
    expect(validateColumnsMock).not.toHaveBeenCalled()
    expect(rawMock).not.toHaveBeenCalled()
  })

  it('should return VALIDATION_ERROR when required columns are missing', async () => {
    validateColumnsMock.mockResolvedValue({
      missingColumns: ['matricula', 'curso'],
      totalRows: 0,
    })

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('VALIDATION_ERROR')
    expect(result.error?.statusCode).toBe(422)
    expect(result.error?.message).toContain('matricula')
    expect(result.error?.message).toContain('curso')
    expect(validateColumnsMock).toHaveBeenCalledWith(expect.any(File), expect.any(Array))
    expect(rawMock).not.toHaveBeenCalled()
  })

  it('should upload the file and return the import summary on success', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    const importSummary = {
      coursesCreated: 2,
      durationMs: 1_234,
      errors: [],
      filename: 'matriculas.xlsx',
      processedRows: 10,
      reportId: 'report-1',
      status: 'CONCLUIDO',
      successRows: 10,
      totalRows: 10,
    }
    rawMock.mockResolvedValue(
      createMockResponse(200, { data: importSummary, message: 'Importado' }),
    )

    const formData = createFormDataWithFile()
    const result = await importMatriculasAction(formData)

    expect(result.success).toBe(true)
    expect(result.error).toBeNull()
    expect(result.errorMessage).toBeNull()
    expect(result.data.importSummary).toEqual(importSummary)
    expect(result.data.message).toBe('Importado')
    expect(rawMock).toHaveBeenCalledWith(
      apiRoutes.importacoesMatriculas,
      expect.objectContaining({ body: formData, method: 'POST' }),
    )
  })

  it('should succeed without a summary when the response has no data', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(200, { message: 'ok' }))

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(true)
    expect(result.data.importSummary).toBeUndefined()
    expect(result.data.message).toBe('ok')
  })

  it('should fall back to the default message when the response has no message', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(200, {}))

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(true)
    expect(result.data.importSummary).toBeUndefined()
    expect(result.data.message).toBe('Importação concluída com sucesso!')
  })

  it('should return the parsed API error when the response is not ok', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(
      createMockResponse(503, {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          details: { rollback: true },
          message: 'Servidor temporariamente indisponível',
          statusCode: 503,
        },
        success: false,
      }),
    )

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.error?.message).toBe('Servidor temporariamente indisponível')
    expect(result.error?.rollback).toBe(true)
    expect(result.errorMessage).toBe('Servidor temporariamente indisponível')
  })

  it('should handle upload timeout as a friendly UNKNOWN error', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    const abortError = new Error('The operation was aborted')
    abortError.name = 'AbortError'
    rawMock.mockRejectedValue(abortError)

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('O upload excedeu o tempo limite. Tente novamente.')
    expect(result.errorMessage).toBe('O upload excedeu o tempo limite. Tente novamente.')
  })

  it('should return a friendly message on network errors', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('Erro de conexão ao importar matrículas')
    expect(result.errorMessage).toBe('Erro de conexão ao importar matrículas')
  })

  it('should read plain-text error responses', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(503, 'Servidor fora do ar', 'text/plain'))

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.error?.statusCode).toBe(503)
    expect(result.error?.message).toBe('Servidor fora do ar')
  })

  it('should return a friendly error when the file cannot be read', async () => {
    validateColumnsMock.mockRejectedValue(new Error('Arquivo corrompido'))

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('Erro de conexão ao importar matrículas')
    expect(rawMock).not.toHaveBeenCalled()
  })

  it('should parse a flat error message from the response', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(422, { message: 'Falha no processamento' }))

    const result = await importMatriculasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.error?.statusCode).toBe(422)
    expect(result.error?.message).toBe('Falha no processamento')
    expect(result.errorMessage).toBe('Falha no processamento')
  })
})

// =========================================================================
// fetchStudentByIdAction()
// =========================================================================
describe('fetchStudentByIdAction', () => {
  const student = {
    celular: null,
    createdAt: '2024-01-01',
    email: 'joao@exemplo.com',
    id: '1',
    matriculas: [],
    nome: 'João',
    nomeSocial: null,
    updatedAt: '2024-01-01',
  }

  it('should return the student found by ID', async () => {
    getMock.mockResolvedValue(mockOkResult({ data: student, message: 'ok', success: true }))

    const result = await fetchStudentByIdAction('1')

    expect(result.success).toBe(true)
    expect(result.data).toEqual(student)
    expect(result.error).toBeNull()
    expect(getMock).toHaveBeenCalledWith(dynamicApiRoutes.estudantePorId('1'), {
      cache: 'no-store',
    })
    expect(getMock).toHaveBeenCalledTimes(1)
  })

  it('should fall back to the full list when the direct fetch fails', async () => {
    getMock
      .mockResolvedValueOnce(mockErrorResult(404, 'NOT_FOUND', 'Não encontrado'))
      .mockResolvedValueOnce(mockOkResult({ data: [student], message: 'ok', success: true }))

    const result = await fetchStudentByIdAction('1')

    expect(result.success).toBe(true)
    expect(result.data).toEqual(student)
    expect(getMock).toHaveBeenCalledTimes(2)
  })

  it('should return null when the student is not found in the list', async () => {
    getMock
      .mockResolvedValueOnce(mockErrorResult(404, 'NOT_FOUND', 'Não encontrado'))
      .mockResolvedValueOnce(mockOkResult({ data: [], message: 'ok', success: true }))

    const result = await fetchStudentByIdAction('1')

    expect(result.success).toBe(true)
    expect(result.data).toBeNull()
  })

  it('should return an error when the list fetch fails', async () => {
    getMock
      .mockResolvedValueOnce(mockErrorResult(404, 'NOT_FOUND', 'Não encontrado'))
      .mockResolvedValueOnce(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchStudentByIdAction('1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should fall back to UNKNOWN when the list fails without an error object', async () => {
    getMock
      .mockResolvedValueOnce(mockErrorResult(404, 'NOT_FOUND', 'Não encontrado'))
      .mockResolvedValueOnce({ data: null, error: null, ok: false, status: 500 })

    const result = await fetchStudentByIdAction('1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('Ocorreu um erro inesperado')
    expect(result.errorMessage).toBe('Falha ao carregar perfil do estudante')
    expect(getMock).toHaveBeenCalledTimes(2)
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchStudentByIdAction('1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// fetchStudentsAction()
// =========================================================================
describe('fetchStudentsAction', () => {
  const studentWithMatricula = {
    celular: null,
    createdAt: '2024-01-01',
    email: 'ana@exemplo.com',
    id: '1',
    matriculas: [{ codigoMatricula: '2024-1' }],
    nome: 'Ana',
    nomeSocial: null,
    updatedAt: '2024-01-01',
  }
  const studentWithoutMatricula = {
    ...studentWithMatricula,
    id: '2',
    matriculas: [],
    nome: 'Bia',
  }

  it('should return only students that have at least one matricula', async () => {
    getMock.mockResolvedValue(
      mockOkResult({
        data: [studentWithMatricula, studentWithoutMatricula],
        message: 'ok',
        success: true,
      }),
    )

    const result = await fetchStudentsAction()

    expect(result.success).toBe(true)
    expect(result.data).toEqual([studentWithMatricula])
    expect(getMock).toHaveBeenCalledWith(apiRoutes.estudante, { cache: 'no-store' })
  })

  it('should return an error when the API fails', async () => {
    getMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchStudentsAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchStudentsAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})
