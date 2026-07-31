import { beforeEach, describe, expect, it, vi } from 'vitest'

import type * as ImportUtils from '@/lib/import-utils'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { validateFileColumns } from '@/lib/import-utils'

import { importFrequenciasAction } from '../frequencias'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

// The real module imports 'server-only', which throws outside a server context
vi.mock('@/lib/api-server', () => ({
  serverApi: { raw: vi.fn() },
}))

// Keep the real parseResponseError; mock only the column validation
vi.mock('@/lib/import-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof ImportUtils>()
  return {
    ...actual,
    validateFileColumns: vi.fn(),
  }
})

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
