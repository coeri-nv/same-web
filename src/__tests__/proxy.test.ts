import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { proxy } from '@/proxy'

function makeRequest(url: string, cookie?: string): NextRequest {
  return new NextRequest(url, { headers: cookie ? { cookie } : {} })
}

describe('proxy - middleware de autenticação', () => {
  it('permite /login sem cookie', () => {
    const response = proxy(makeRequest('http://localhost:3000/login'))

    expect(response.status).toBe(200)
  })

  it('redireciona /login para / quando há cookie de sessão', () => {
    const response = proxy(
      makeRequest('http://localhost:3000/login', 'better-auth.session_token=abc'),
    )

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/')
  })

  it('permite /login?expired=1 mesmo com cookie (sessão stale) — evita loop de redirect', () => {
    const response = proxy(
      makeRequest('http://localhost:3000/login?expired=1', 'better-auth.session_token=abc'),
    )

    expect(response.status).toBe(200)
  })

  it('redireciona rotas protegidas para /login preservando o destino', () => {
    const response = proxy(makeRequest('http://localhost:3000/estudantes'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/login?callbackUrl=%2Festudantes',
    )
  })

  it('preserva a query string do destino no callbackUrl', () => {
    const response = proxy(makeRequest('http://localhost:3000/estudantes?semestre=2026-1'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/login?callbackUrl=%2Festudantes%3Fsemestre%3D2026-1',
    )
  })

  it('redireciona a raiz sem callbackUrl', () => {
    const response = proxy(makeRequest('http://localhost:3000/'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/login')
  })

  it('permite /aceitar-convite sem cookie (público)', () => {
    const response = proxy(makeRequest('http://localhost:3000/aceitar-convite?token=abc'))

    expect(response.status).toBe(200)
  })

  it('permite rotas protegidas quando há cookie', () => {
    const response = proxy(
      makeRequest('http://localhost:3000/dashboard', 'better-auth.session_token=abc'),
    )

    expect(response.status).toBe(200)
  })

  it('aceita o cookie com prefixo __Secure- (produção) em rota protegida', () => {
    const response = proxy(
      makeRequest('http://localhost:3000/dashboard', '__Secure-better-auth.session_token=abc'),
    )

    expect(response.status).toBe(200)
  })

  it('redireciona /login para / quando o cookie tem prefixo __Secure-', () => {
    const response = proxy(
      makeRequest('http://localhost:3000/login', '__Secure-better-auth.session_token=abc'),
    )

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/')
  })
})

describe('proxy - autenticação desabilitada (NEXT_PUBLIC_DISABLE_AUTH=true)', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_DISABLE_AUTH = 'true'
  })

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_DISABLE_AUTH
  })

  it('permite rota protegida sem cookie', () => {
    const response = proxy(makeRequest('http://localhost:3000/estudantes'))

    expect(response.status).toBe(200)
  })

  it('permite a raiz sem cookie (não redireciona para /login)', () => {
    const response = proxy(makeRequest('http://localhost:3000/'))

    expect(response.status).toBe(200)
  })

  it('redireciona /login para / (não exibe formulário de login)', () => {
    const response = proxy(makeRequest('http://localhost:3000/login'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/')
  })

  it('permite /aceitar-convite sem cookie', () => {
    const response = proxy(makeRequest('http://localhost:3000/aceitar-convite?token=abc'))

    expect(response.status).toBe(200)
  })

  it('redireciona /perfil para /dashboard (rota exige identidade)', () => {
    const response = proxy(makeRequest('http://localhost:3000/perfil'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/dashboard')
  })

  it('redireciona sub-rotas de /perfil para /dashboard', () => {
    const response = proxy(makeRequest('http://localhost:3000/perfil/senha'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/dashboard')
  })

  it('não confunde rota com prefixo parecido (/perfil-x) com /perfil', () => {
    const response = proxy(makeRequest('http://localhost:3000/perfil-x'))

    expect(response.status).toBe(200)
  })
})
