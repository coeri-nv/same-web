import { describe, expect, it } from 'vitest'

import {
  getLoginErrorMessage,
  LOGIN_INVALID_ORIGIN_MESSAGE,
  LOGIN_NETWORK_ERROR_MESSAGE,
  LOGIN_RATE_LIMIT_MESSAGE,
} from '../login-errors'

describe('getLoginErrorMessage', () => {
  it('deve retornar fallback genérico quando não há erro', () => {
    expect(getLoginErrorMessage(null)).toBe('Falha no login. Tente novamente.')
    expect(getLoginErrorMessage(undefined)).toBe('Falha no login. Tente novamente.')
  })

  it('deve mapear credenciais inválidas', () => {
    expect(
      getLoginErrorMessage({
        code: 'INVALID_EMAIL_OR_PASSWORD',
        message: 'Invalid email or password',
      }),
    ).toBe('E-mail ou senha incorretos.')
  })

  it('deve mapear erro de rede (status 0)', () => {
    expect(getLoginErrorMessage({ message: 'fetch failed', status: 0 })).toBe(
      LOGIN_NETWORK_ERROR_MESSAGE,
    )
  })

  it('deve mapear backend fora do ar (BACKEND_UNAVAILABLE do proxy)', () => {
    expect(
      getLoginErrorMessage({
        code: 'BACKEND_UNAVAILABLE',
        message: 'Serviço de autenticação indisponível. Tente novamente em instantes.',
        status: 503,
      }),
    ).toBe(LOGIN_NETWORK_ERROR_MESSAGE)
  })

  it('deve mapear 429 do Better Auth sem código', () => {
    expect(
      getLoginErrorMessage({
        message: 'Too many requests. Please try again later.',
        status: 429,
      }),
    ).toBe(LOGIN_RATE_LIMIT_MESSAGE)
  })

  it('deve mapear 429 do rate limiter custom do backend (código aninhado)', () => {
    expect(
      getLoginErrorMessage({
        error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Limite de requisições excedido.' },
        status: 429,
      }),
    ).toBe(LOGIN_RATE_LIMIT_MESSAGE)
  })

  it('deve mapear origem não confiável (INVALID_ORIGIN do Better Auth)', () => {
    expect(
      getLoginErrorMessage({
        code: 'INVALID_ORIGIN',
        message: 'Invalid origin',
        status: 403,
      }),
    ).toBe(LOGIN_INVALID_ORIGIN_MESSAGE)
  })

  it('deve usar a mensagem crua como fallback', () => {
    expect(getLoginErrorMessage({ message: 'Algo deu errado' })).toBe('Algo deu errado')
  })

  it('deve usar fallback genérico quando a mensagem crua é vazia', () => {
    expect(getLoginErrorMessage({ message: '' })).toBe('Falha no login. Tente novamente.')
  })
})
