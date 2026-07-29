import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api, buildHeaders, buildUrl, parseApiError } from '../api'

// ---------------------------------------------------------------------------
// Mock global fetch
// ---------------------------------------------------------------------------

function createMockResponse(status: number, body: unknown, options?: { contentType?: string }) {
  const contentType = options?.contentType ?? 'application/json'

  return {
    headers: {
      get: (_key: string) => contentType,
      has: (_key: string) => true,
    },
    json: () => Promise.resolve(body),
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
  }
}

beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(new Response()))
})

afterEach(() => {
  vi.restoreAllMocks()
})

// =========================================================================
// buildUrl()
// =========================================================================
describe('buildUrl', () => {
  it('should concatenate base URL and path', () => {
    expect(buildUrl('/api/students', 'http://localhost:3001')).toBe(
      'http://localhost:3001/api/students',
    )
  })

  it('should handle base URL with trailing slash', () => {
    expect(buildUrl('/api/students', 'http://localhost:3001/')).toBe(
      'http://localhost:3001/api/students',
    )
  })

  it('should handle path without leading slash', () => {
    expect(buildUrl('api/students', 'http://localhost:3001')).toBe(
      'http://localhost:3001/api/students',
    )
  })

  it('should return path only when no base URL', () => {
    expect(buildUrl('/api/students')).toBe('/api/students')
  })

  it('should avoid double slashes', () => {
    expect(buildUrl('/api/students', 'http://localhost:3001/')).toBe(
      'http://localhost:3001/api/students',
    )
  })
})

// =========================================================================
// buildHeaders()
// =========================================================================
describe('buildHeaders', () => {
  it('should set Content-Type when body is provided', () => {
    const headers = buildHeaders({ body: { name: 'John' } })
    const h = new Headers(headers)
    expect(h.get('Content-Type')).toBe('application/json')
    expect(h.get('Accept')).toBe('application/json')
  })

  it('should not set Content-Type when there is no body', () => {
    const headers = buildHeaders({})
    const h = new Headers(headers)
    expect(h.get('Content-Type')).toBeNull()
    expect(h.get('Accept')).toBe('application/json')
  })

  it('should not override custom Content-Type', () => {
    const headers = buildHeaders({
      body: { name: 'John' },
      headers: { 'Content-Type': 'text/plain' },
    })
    const h = new Headers(headers)
    expect(h.get('Content-Type')).toBe('text/plain')
  })

  it('should not override custom Accept', () => {
    const headers = buildHeaders({
      headers: { Accept: 'text/html' },
    })
    const h = new Headers(headers)
    expect(h.get('Accept')).toBe('text/html')
  })
})

// =========================================================================
// parseApiError()
// =========================================================================
describe('parseApiError', () => {
  it('should return status-based error for null body', () => {
    const result = parseApiError(404, null)
    expect(result.code).toBe('NOT_FOUND')
    expect(result.message).toBe('Recurso não encontrado')
    expect(result.statusCode).toBe(404)
  })

  it('should parse wrapped API error format', () => {
    const body = {
      error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos', statusCode: 422 },
      success: false,
    }
    const result = parseApiError(422, body)
    expect(result.code).toBe('VALIDATION_ERROR')
    expect(result.message).toBe('Dados inválidos')
    expect(result.statusCode).toBe(422)
  })

  it('should parse error with field details', () => {
    const body = {
      error: {
        code: 'VALIDATION_ERROR',
        details: [
          { field: 'nome', message: 'Nome é obrigatório', problem: 'required', value: '' },
          { field: 'email', message: 'E-mail inválido', problem: 'format', value: 'invalido' },
        ],
        message: 'Erro de validação',
        statusCode: 422,
      },
      success: false,
    }
    const result = parseApiError(422, body)
    expect(result.details).toHaveLength(2)
    expect(result.fields?.nome).toBe('Nome é obrigatório')
    expect(result.fields?.email).toBe('E-mail inválido')
  })

  it('should parse flat error body', () => {
    const body = { code: 'FORBIDDEN', message: 'Acesso negado' }
    const result = parseApiError(403, body)
    expect(result.code).toBe('FORBIDDEN')
    expect(result.message).toBe('Acesso negado')
  })

  it('should fallback to status-based code for unknown body', () => {
    const body = { foo: 'bar' }
    const result = parseApiError(500, body)
    expect(result.code).toBe('INTERNAL_ERROR')
  })

  it('should handle string body', () => {
    const result = parseApiError(400, 'Bad request')
    expect(result.code).toBe('BAD_REQUEST')
    expect(result.message).toBe('Bad request')
  })
})

// =========================================================================
// api.get() — sucesso
// =========================================================================
describe('api.get', () => {
  it('should return parsed data on success', async () => {
    vi.mocked(fetch).mockResolvedValue(
      createMockResponse(200, [{ id: '1', nome: 'João' }]) as Response,
    )

    const result = await api.get<Array<{ id: string; nome: string }>>('/api/students')

    expect(result.ok).toBe(true)
    expect(result.status).toBe(200)
    expect(result.data).toHaveLength(1)
    expect(result.data?.[0]?.nome).toBe('João')
    expect(result.error).toBeNull()
  })

  it('should pass baseUrl to fetch', async () => {
    const mockFetch = vi
      .mocked(fetch)
      .mockResolvedValue(createMockResponse(200, { ok: true }) as Response)

    await api.get('/api/students', { baseUrl: 'http://api.example.com' })

    const [url] = mockFetch.mock.calls[0]
    expect(url).toBe('http://api.example.com/api/students')
  })

  it('should handle 404 error', async () => {
    vi.mocked(fetch).mockResolvedValue(
      createMockResponse(404, {
        error: { code: 'NOT_FOUND', message: 'Recurso não encontrado', statusCode: 404 },
        success: false,
      }) as Response,
    )

    const result = await api.get('/api/students/999')

    expect(result.ok).toBe(false)
    expect(result.status).toBe(404)
    expect(result.error?.code).toBe('NOT_FOUND')
    expect(result.data).toBeNull()
  })

  it('should handle 422 validation error with details', async () => {
    vi.mocked(fetch).mockResolvedValue(
      createMockResponse(422, {
        error: {
          code: 'VALIDATION_ERROR',
          details: [
            { field: 'nome', message: 'Nome é obrigatório', problem: 'required', value: '' },
          ],
          message: 'Erro de validação',
          statusCode: 422,
        },
        success: false,
      }) as Response,
    )

    const result = await api.get('/api/students', { body: { nome: '' } })

    expect(result.ok).toBe(false)
    expect(result.error?.code).toBe('VALIDATION_ERROR')
    expect(result.error?.details).toHaveLength(1)
    expect(result.error?.details?.[0]?.field).toBe('nome')
  })

  it('should handle network error (TypeError)', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'))

    const result = await api.get('/api/students')

    expect(result.ok).toBe(false)
    expect(result.status).toBe(0)
    expect(result.error?.code).toBe('UNKNOWN')
    expect(result.error?.message).toBe(
      'Não foi possível conectar ao servidor. Verifique sua conexão de rede.',
    )
  })

  it('should handle generic error', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Algo deu errado'))

    const result = await api.get('/api/students')

    expect(result.ok).toBe(false)
    expect(result.error?.message).toBe('Algo deu errado')
  })
})

// =========================================================================
// api.post()
// =========================================================================
describe('api.post', () => {
  it('should POST with JSON body and return created data', async () => {
    const mockFetch = vi
      .mocked(fetch)
      .mockResolvedValue(createMockResponse(201, { id: '42', nome: 'Novo Curso' }) as Response)

    const body = { nome: 'Novo Curso' }
    const result = await api.post<{ id: string; nome: string }>('/api/cursos', { body })

    expect(result.ok).toBe(true)
    expect(result.status).toBe(201)
    expect(result.data?.nome).toBe('Novo Curso')

    // Verify POST method and JSON body
    const [, init] = mockFetch.mock.calls[0]
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe(JSON.stringify(body))
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json')
  })

  it('should handle validation error on POST', async () => {
    vi.mocked(fetch).mockResolvedValue(
      createMockResponse(422, {
        error: {
          code: 'VALIDATION_ERROR',
          details: [{ field: 'nome', message: 'Nome já existe', problem: 'unique', value: 'ADS' }],
          message: 'Erro de validação',
          statusCode: 422,
        },
        success: false,
      }) as Response,
    )

    const result = await api.post('/api/cursos', { body: { nome: 'ADS' } })

    expect(result.ok).toBe(false)
    expect(result.error?.code).toBe('VALIDATION_ERROR')
    expect(result.error?.details?.[0]?.field).toBe('nome')
  })
})

// =========================================================================
// api.delete()
// =========================================================================
describe('api.delete', () => {
  it('should send DELETE request', async () => {
    const mockFetch = vi
      .mocked(fetch)
      .mockResolvedValue(createMockResponse(204, null, { contentType: '' }) as Response)

    const result = await api.delete('/api/cursos/42')

    expect(result.ok).toBe(true)
    const [, init] = mockFetch.mock.calls[0]
    expect(init?.method).toBe('DELETE')
  })
})

// =========================================================================
// api.put()
// =========================================================================
describe('api.put', () => {
  it('should send PUT request with body', async () => {
    const mockFetch = vi
      .mocked(fetch)
      .mockResolvedValue(createMockResponse(200, { id: '42', nome: 'Atualizado' }) as Response)

    const result = await api.put('/api/cursos/42', { body: { nome: 'Atualizado' } })

    expect(result.ok).toBe(true)
    const [, init] = mockFetch.mock.calls[0]
    expect(init?.method).toBe('PUT')
    expect(init?.body).toBe(JSON.stringify({ nome: 'Atualizado' }))
  })
})

// =========================================================================
// api.patch()
// =========================================================================
describe('api.patch', () => {
  it('should send PATCH request with body', async () => {
    const mockFetch = vi
      .mocked(fetch)
      .mockResolvedValue(createMockResponse(200, { id: '42', nome: 'Parcial' }) as Response)

    const result = await api.patch('/api/cursos/42', { body: { nome: 'Parcial' } })

    expect(result.ok).toBe(true)
    const [, init] = mockFetch.mock.calls[0]
    expect(init?.method).toBe('PATCH')
  })
})

// =========================================================================
// api.raw()
// =========================================================================
describe('api.raw', () => {
  it('should return raw Response for custom handling', async () => {
    const mockResponse = new Response('raw data', { status: 200 })
    vi.mocked(fetch).mockResolvedValue(mockResponse)

    const response = await api.raw('/api/export')

    expect(response).toBe(mockResponse)
    expect(await response.text()).toBe('raw data')
  })

  it('should pass custom init without JSON-stringification', async () => {
    const formData = new FormData()
    const mockFetch = vi.mocked(fetch).mockResolvedValue(new Response())

    await api.raw('/api/upload', { body: formData, method: 'POST' })

    const [, init] = mockFetch.mock.calls[0]
    expect(init?.body).toBe(formData) // Not JSON-stringified
  })
})

// =========================================================================
// Non-JSON response
// =========================================================================
describe('non-JSON response', () => {
  it('should handle plain text response', async () => {
    vi.mocked(fetch).mockResolvedValue(
      createMockResponse(200, 'texto puro', { contentType: 'text/plain' }) as Response,
    )

    const result = await api.get<string>('/api/plain')

    expect(result.ok).toBe(true)
  })
})
