import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiError, ApiResult } from '@/lib/api'
import type * as ImportUtils from '@/lib/import-utils'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { validateFileColumns } from '@/lib/import-utils'

import {
  fetchFrequenciasAction,
  fetchFrequenciasByStudentAction,
  importFrequenciasAction,
} from '../frequencias'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

// The real module imports 'server-only', which throws outside a server context
vi.mock('@/lib/api-server', () => ({
  serverApi: {
    get: vi.fn(),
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
  formData.append('file', new File(['conteudo'], 'frequencias.xlsx'))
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
// importFrequenciasAction()
// =========================================================================
describe('importFrequenciasAction', () => {
  it('should return BAD_REQUEST when no file is sent', async () => {
    const result = await importFrequenciasAction(new FormData())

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

    const result = await importFrequenciasAction(createFormDataWithFile())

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
      durationMs: 1_234,
      errors: [],
      filename: 'frequencias.xlsx',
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
    const result = await importFrequenciasAction(formData)

    expect(result.success).toBe(true)
    expect(result.error).toBeNull()
    expect(result.errorMessage).toBeNull()
    expect(result.data.importSummary).toEqual(importSummary)
    expect(result.data.message).toBe('Importado')
    expect(rawMock).toHaveBeenCalledWith(
      apiRoutes.importacoesFrequencias,
      expect.objectContaining({ body: formData, method: 'POST' }),
    )
  })

  it('should succeed without a summary when the response has no data', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(200, { message: 'ok' }))

    const result = await importFrequenciasAction(createFormDataWithFile())

    expect(result.success).toBe(true)
    expect(result.data.importSummary).toBeUndefined()
    expect(result.data.message).toBe('ok')
  })

  it('should fall back to the default message when the response has no message', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(200, {}))

    const result = await importFrequenciasAction(createFormDataWithFile())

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

    const result = await importFrequenciasAction(createFormDataWithFile())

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

    const result = await importFrequenciasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('O upload excedeu o tempo limite. Tente novamente.')
    expect(result.errorMessage).toBe('O upload excedeu o tempo limite. Tente novamente.')
  })

  it('should return a friendly message on network errors', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await importFrequenciasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('Erro de conexão ao importar frequências')
    expect(result.errorMessage).toBe('Erro de conexão ao importar frequências')
  })

  it('should read plain-text error responses', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(503, 'Servidor fora do ar', 'text/plain'))

    const result = await importFrequenciasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.error?.statusCode).toBe(503)
    expect(result.error?.message).toBe('Servidor fora do ar')
  })

  it('should return a friendly error when the file cannot be read', async () => {
    validateColumnsMock.mockRejectedValue(new Error('Arquivo corrompido'))

    const result = await importFrequenciasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.error?.message).toBe('Erro de conexão ao importar frequências')
    expect(rawMock).not.toHaveBeenCalled()
  })

  it('should parse a flat error message from the response', async () => {
    validateColumnsMock.mockResolvedValue({ missingColumns: [], totalRows: 10 })
    rawMock.mockResolvedValue(createMockResponse(422, { message: 'Falha no processamento' }))

    const result = await importFrequenciasAction(createFormDataWithFile())

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.error?.statusCode).toBe(422)
    expect(result.error?.message).toBe('Falha no processamento')
    expect(result.errorMessage).toBe('Falha no processamento')
  })
})

// =========================================================================
// fetchFrequenciasAction()
// =========================================================================
describe('fetchFrequenciasAction', () => {
  const frequencia = {
    aulasPeriodo: 69,
    classe: 'B',
    createdAt: '2026-07-31T14:10:42.786Z',
    cursoId: 'curso-1',
    emailInstitucional: 'henrique@instituicao.edu',
    estudante: {
      celular: '(72) 93925-03602',
      email: 'henrique_moreira@icloud.com',
      id: 'est-1',
      nome: 'HENRIQUE CASTRO MOREIRA',
      nomeSocial: null,
    },
    estudanteId: 'est-1',
    faltas: 2,
    id: 'freq-1',
    matriculaId: 'mat-1',
    percentualFaltasNoPeriodo: 2.9,
    percentualFaltasTotal: 2.3,
    professor: 'PROF. MARCELO SANTOS',
    quantidadeAulas: 87,
    situacaoUC: 'Em curso',
    unidadeCurricular: 'Álgebra Linear',
    updatedAt: '2026-07-31T14:10:42.786Z',
  }

  it('should fetch all frequencies on success', async () => {
    getMock.mockResolvedValue(
      mockOkResult({ data: [frequencia], message: 'ok', success: true, total: 1 }),
    )

    const result = await fetchFrequenciasAction()

    expect(result.success).toBe(true)
    expect(result.error).toBeNull()
    expect(result.errorMessage).toBeNull()
    expect(result.data).toEqual([frequencia])
    expect(getMock).toHaveBeenCalledWith(apiRoutes.frequencias, { cache: 'no-store' })
  })

  it('should return an error when the API fails', async () => {
    getMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchFrequenciasAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchFrequenciasAction()

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.statusCode).toBe(0)
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})

// =========================================================================
// fetchFrequenciasByStudentAction()
// =========================================================================
describe('fetchFrequenciasByStudentAction', () => {
  const frequenciaEst1 = {
    aulasPeriodo: 69,
    classe: 'B',
    createdAt: '2026-07-31T14:10:42.786Z',
    cursoId: 'curso-1',
    emailInstitucional: 'henrique@instituicao.edu',
    estudante: {
      celular: '(72) 93925-03602',
      email: 'henrique_moreira@icloud.com',
      id: 'est-1',
      nome: 'HENRIQUE CASTRO MOREIRA',
      nomeSocial: null,
    },
    estudanteId: 'est-1',
    faltas: 2,
    id: 'freq-1',
    matriculaId: 'mat-1',
    percentualFaltasNoPeriodo: 2.9,
    percentualFaltasTotal: 2.3,
    professor: 'PROF. MARCELO SANTOS',
    quantidadeAulas: 87,
    situacaoUC: 'Em curso',
    unidadeCurricular: 'Álgebra Linear',
    updatedAt: '2026-07-31T14:10:42.786Z',
  }
  const frequenciaEst2 = {
    ...frequenciaEst1,
    estudante: { ...frequenciaEst1.estudante, id: 'est-2', nome: 'ANA SOUSA' },
    estudanteId: 'est-2',
    id: 'freq-2',
    unidadeCurricular: 'Programação II',
  }

  it('should return only the frequencies of the given student', async () => {
    getMock.mockResolvedValue(
      mockOkResult({
        data: [frequenciaEst1, frequenciaEst2],
        message: 'ok',
        success: true,
        total: 2,
      }),
    )

    const result = await fetchFrequenciasByStudentAction('est-1')

    expect(result.success).toBe(true)
    expect(result.data).toEqual([frequenciaEst1])
    expect(getMock).toHaveBeenCalledWith(apiRoutes.frequencias, { cache: 'no-store' })
  })

  it('should return an empty list when the student has no frequencies', async () => {
    getMock.mockResolvedValue(
      mockOkResult({ data: [frequenciaEst2], message: 'ok', success: true, total: 1 }),
    )

    const result = await fetchFrequenciasByStudentAction('est-1')

    expect(result.success).toBe(true)
    expect(result.data).toEqual([])
  })

  it('should return an error when the API fails', async () => {
    getMock.mockResolvedValue(mockErrorResult(500, 'INTERNAL_ERROR', 'Erro interno'))

    const result = await fetchFrequenciasByStudentAction('est-1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('INTERNAL_ERROR')
    expect(result.errorMessage).toBe('Erro interno')
  })

  it('should return a friendly message on network errors', async () => {
    getMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await fetchFrequenciasByStudentAction('est-1')

    expect(result.success).toBe(false)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.errorMessage).toBe('Erro de conexão com o servidor')
  })
})
