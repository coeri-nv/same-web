import { describe, expect, it } from 'vitest'

import { mapStatusToCode, mapStatusToMessage } from '../api'

// ---------------------------------------------------------------------------
// mapStatusToMessage()
// ---------------------------------------------------------------------------
describe('mapStatusToMessage', () => {
  it('should return message for 400', () => {
    expect(mapStatusToMessage(400)).toBe('Requisição inválida')
  })

  it('should return message for 401', () => {
    expect(mapStatusToMessage(401)).toBe('Não autorizado')
  })

  it('should return message for 403', () => {
    expect(mapStatusToMessage(403)).toBe('Acesso proibido')
  })

  it('should return message for 404', () => {
    expect(mapStatusToMessage(404)).toBe('Recurso não encontrado')
  })

  it('should return message for 409', () => {
    expect(mapStatusToMessage(409)).toBe('Conflito ao processar a requisição')
  })

  it('should return message for 413', () => {
    expect(mapStatusToMessage(413)).toBe('Arquivo excede o tamanho máximo permitido')
  })

  it('should return message for 422', () => {
    expect(mapStatusToMessage(422)).toBe('Erro de validação')
  })

  it('should return message for 500', () => {
    expect(mapStatusToMessage(500)).toBe('Erro interno do servidor')
  })

  it('should return message for 503', () => {
    expect(mapStatusToMessage(503)).toBe('Serviço temporariamente indisponível')
  })

  it('should return fallback for unknown status', () => {
    expect(mapStatusToMessage(418)).toBe('Erro desconhecido (418)')
  })

  it('should return fallback for 0 (network error)', () => {
    expect(mapStatusToMessage(0)).toBe('Erro desconhecido (0)')
  })
})

// ---------------------------------------------------------------------------
// mapStatusToCode()
// ---------------------------------------------------------------------------
describe('mapStatusToCode', () => {
  it('should map 400 to BAD_REQUEST', () => {
    expect(mapStatusToCode(400)).toBe('BAD_REQUEST')
  })

  it('should map 401 to UNAUTHORIZED', () => {
    expect(mapStatusToCode(401)).toBe('UNAUTHORIZED')
  })

  it('should map 403 to FORBIDDEN', () => {
    expect(mapStatusToCode(403)).toBe('FORBIDDEN')
  })

  it('should map 404 to NOT_FOUND', () => {
    expect(mapStatusToCode(404)).toBe('NOT_FOUND')
  })

  it('should map 409 to CONFLICT', () => {
    expect(mapStatusToCode(409)).toBe('CONFLICT')
  })

  it('should map 413 to IMPORTACAO_ARQUIVO_MUITO_GRANDE', () => {
    expect(mapStatusToCode(413)).toBe('IMPORTACAO_ARQUIVO_MUITO_GRANDE')
  })

  it('should map 422 to VALIDATION_ERROR', () => {
    expect(mapStatusToCode(422)).toBe('VALIDATION_ERROR')
  })

  it('should map 503 to SERVICE_UNAVAILABLE', () => {
    expect(mapStatusToCode(503)).toBe('SERVICE_UNAVAILABLE')
  })

  it('should map 500+ to INTERNAL_ERROR', () => {
    expect(mapStatusToCode(500)).toBe('INTERNAL_ERROR')
    expect(mapStatusToCode(502)).toBe('INTERNAL_ERROR')
  })

  it('should map 300s and other codes to UNKNOWN', () => {
    expect(mapStatusToCode(302)).toBe('UNKNOWN')
    expect(mapStatusToCode(418)).toBe('UNKNOWN')
  })
})
