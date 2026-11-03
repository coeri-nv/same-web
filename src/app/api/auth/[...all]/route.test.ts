import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

process.env.BACKEND_API_URL = 'http://backend.test'

const { POST } = await import('./route')

const fetchMock = vi.fn()

function capturedForwardedHeaders(): Headers {
  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
  return new Headers(init.headers)
}

function makeAuthRequest(headers: Record<string, string> = {}): NextRequest {
  return new NextRequest('http://localhost:3000/api/auth/sign-in/email', {
    headers: { 'content-type': 'application/json', ...headers },
    method: 'POST',
  })
}

function makeSignOutRequest(): NextRequest {
  return new NextRequest('http://localhost:3000/api/auth/sign-out', {
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  })
}

function mockBackendOk() {
  fetchMock.mockImplementation(() => {
    return Promise.resolve(
      new Response(JSON.stringify({ token: 'sessao', user: { id: 'u1' } }), {
        headers: { 'content-type': 'application/json' },
        status: 200,
      }),
    )
  })
}

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

describe('proxy de auth (/api/auth/*) - IP do cliente', () => {
  it('não repassa X-Forwarded-For vindo do navegador (spoof) ao backend', async () => {
    vi.stubGlobal('fetch', fetchMock)
    mockBackendOk()

    await POST(makeAuthRequest({ 'x-forwarded-for': '1.2.3.4' }))

    expect(capturedForwardedHeaders().get('x-forwarded-for')).toBeNull()
  })

  it('repassa x-real-ip (reverse proxy) como x-forwarded-for', async () => {
    vi.stubGlobal('fetch', fetchMock)
    mockBackendOk()

    await POST(makeAuthRequest({ 'x-real-ip': '203.0.113.9' }))

    const forwarded = capturedForwardedHeaders()
    expect(forwarded.get('x-forwarded-for')).toBe('203.0.113.9')
    expect(forwarded.get('x-real-ip')).toBeNull()
  })

  it('não repassa x-forwarded-for quando não há reverse proxy (sem x-real-ip)', async () => {
    vi.stubGlobal('fetch', fetchMock)
    mockBackendOk()

    await POST(makeAuthRequest())

    expect(capturedForwardedHeaders().get('x-forwarded-for')).toBeNull()
  })
})

describe('proxy de auth (/api/auth/*) - resposta', () => {
  it('repassa o Set-Cookie de sessão do backend para o navegador', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockImplementation(() => {
      return Promise.resolve(
        new Response(null, {
          headers: { 'set-cookie': 'better-auth.session_token=new-sessao; Path=/; HttpOnly' },
          status: 200,
        }),
      )
    })

    const response = await POST(makeAuthRequest())

    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toContain('better-auth.session_token=new-sessao')
  })

  it('responde 503 com código reconhecível quando o backend está fora do ar', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))

    const response = await POST(makeAuthRequest())

    expect(response.status).toBe(503)
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('BACKEND_UNAVAILABLE')
  })
})

describe('proxy de auth - sign-out resiliente (backend indisponível)', () => {
  it('limpa o cookie local e responde sucesso quando o backend está fora do ar', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))

    const response = await POST(makeSignOutRequest())

    expect(response.status).toBe(200)
    const body = (await response.json()) as { success: boolean }
    expect(body.success).toBe(true)

    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('better-auth.session_token=')
    expect(setCookie).toContain('Max-Age=0')
  })

  it('limpa as duas variantes do cookie de sessão (com e sem __Secure-)', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))

    const response = await POST(makeSignOutRequest())

    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('better-auth.session_token=')
    expect(setCookie).toContain('__Secure-better-auth.session_token=')
    expect(setCookie.match(/Max-Age=0/g)).toHaveLength(2)
  })

  it('limpa o cookie local quando o backend responde 5xx no sign-out', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockImplementation(() => Promise.resolve(new Response('erro', { status: 500 })))

    const response = await POST(makeSignOutRequest())

    expect(response.status).toBe(200)
    const body = (await response.json()) as { success: boolean }
    expect(body.success).toBe(true)

    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('Max-Age=0')
  })

  it('limpa o cookie local quando o backend responde 403 no sign-out (CSRF/origem não confiável)', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ code: 'INVALID_ORIGIN', message: 'Invalid origin' }), {
          headers: { 'content-type': 'application/json' },
          status: 403,
        }),
      ),
    )

    const response = await POST(makeSignOutRequest())

    expect(response.status).toBe(200)
    const body = (await response.json()) as { success: boolean }
    expect(body.success).toBe(true)

    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('Max-Age=0')
  })

  it('mantém o repasse normal quando o sign-out responde 200', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 200 })))

    const response = await POST(makeSignOutRequest())

    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('mantém 503 para outros endpoints de auth quando o backend está fora do ar', async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))

    const response = await POST(makeAuthRequest())

    expect(response.status).toBe(503)
  })
})
