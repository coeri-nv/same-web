import { describe, expect, it } from 'vitest'

import {
  buildLoginRedirectUrl,
  getCallbackUrlFromReferer,
  sanitizeCallbackUrl,
} from '../callback-url'

const ORIGIN = 'http://localhost:3000'

describe('sanitizeCallbackUrl', () => {
  it('deve retornar undefined quando o valor é ausente ou vazio', () => {
    expect(sanitizeCallbackUrl(undefined, ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl(null, ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl('', ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl('   ', ORIGIN)).toBeUndefined()
  })

  it('deve aceitar caminhos internos relativos', () => {
    expect(sanitizeCallbackUrl('/dashboard', ORIGIN)).toBe('/dashboard')
    expect(sanitizeCallbackUrl('/estudantes', ORIGIN)).toBe('/estudantes')
    expect(sanitizeCallbackUrl('/frequencias/1/edit', ORIGIN)).toBe('/frequencias/1/edit')
    expect(sanitizeCallbackUrl('/calendarios?semestre=2026/1', ORIGIN)).toBe(
      '/calendarios?semestre=2026/1',
    )
  })

  it('deve rejeitar URLs externas (open redirect)', () => {
    expect(sanitizeCallbackUrl('https://evil.com', ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl('http://evil.com/phishing', ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl('//evil.com', ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl('//evil.com/path', ORIGIN)).toBeUndefined()
  })

  it('deve rejeitar caminhos com esquema embutido', () => {
    expect(sanitizeCallbackUrl('javascript:alert(1)', ORIGIN)).toBeUndefined()
    expect(sanitizeCallbackUrl('\\evil.com', ORIGIN)).toBeUndefined()
  })

  it('deve ignorar espaços ao redor do valor', () => {
    expect(sanitizeCallbackUrl('  /dashboard  ', ORIGIN)).toBe('/dashboard')
  })
})

describe('getCallbackUrlFromReferer', () => {
  it('deve retornar undefined quando não há referer', () => {
    expect(getCallbackUrlFromReferer(null, 'localhost:3000')).toBeUndefined()
    expect(getCallbackUrlFromReferer(undefined, 'localhost:3000')).toBeUndefined()
  })

  it('deve extrair pathname + search de referer da mesma origem', () => {
    expect(getCallbackUrlFromReferer('http://localhost:3000/estudantes', 'localhost:3000')).toBe(
      '/estudantes',
    )
    expect(
      getCallbackUrlFromReferer(
        'http://localhost:3000/estudantes?semestre=2026-1&pagina=2',
        'localhost:3000',
      ),
    ).toBe('/estudantes?semestre=2026-1&pagina=2')
  })

  it('deve rejeitar referer de outra origem', () => {
    expect(getCallbackUrlFromReferer('https://evil.com/phishing', 'localhost:3000')).toBeUndefined()
  })

  it('deve retornar undefined para referer inválido', () => {
    expect(getCallbackUrlFromReferer('não é uma url', 'localhost:3000')).toBeUndefined()
  })
})

describe('buildLoginRedirectUrl', () => {
  it('monta /login?expired=1 sem callbackUrl', () => {
    expect(buildLoginRedirectUrl()).toBe('/login?expired=1')
  })

  it('inclui o callbackUrl quando informado (com encoding)', () => {
    expect(buildLoginRedirectUrl('/estudantes')).toBe('/login?expired=1&callbackUrl=%2Festudantes')
    expect(buildLoginRedirectUrl('/estudantes?semestre=2026-1')).toBe(
      '/login?expired=1&callbackUrl=%2Festudantes%3Fsemestre%3D2026-1',
    )
  })
})
