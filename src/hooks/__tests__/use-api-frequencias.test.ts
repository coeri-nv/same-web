import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiFrequenciaDTO as Frequencia } from '@/types/api'

const { fetchFrequenciasAction } = vi.hoisted(() => ({ fetchFrequenciasAction: vi.fn() }))
vi.mock('@/lib/actions/frequencias', () => ({ fetchFrequenciasAction }))

import { useApiFrequencias } from '../use-api-frequencias'

const initialFrequencias = [
  { cursoId: 'c1', matriculaId: 'm1', unidadeCurricular: 'Matemática' },
] as Frequencia[]

function failureResult(error: unknown) {
  return { data: [] as Frequencia[], error, errorMessage: 'Falha ao carregar', success: false }
}

function successResult(data: Frequencia[]) {
  return { data, error: null, errorMessage: null, success: true }
}

describe('useApiFrequencias', () => {
  beforeEach(() => {
    fetchFrequenciasAction.mockReset()
  })

  it('should start with the initial data and no error', () => {
    const { result } = renderHook(() => useApiFrequencias({ initialFrequencias }))

    expect(result.current.frequencias).toEqual(initialFrequencias)
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBe(false)
    expect(result.current.errorMessage).toBeNull()
    expect(result.current.errorDetails).toBeNull()
  })

  it('should reflect an initial fetch error', () => {
    const apiError = {
      code: 'UNAUTHORIZED' as const,
      message: 'Não autorizado',
      statusCode: 401,
    }
    const { result } = renderHook(() =>
      useApiFrequencias({ initialError: apiError, initialFrequencias: [] }),
    )

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Não autorizado')
  })

  it('should update the data on a successful refetch', async () => {
    const refreshed = [
      { cursoId: 'c2', matriculaId: 'm2', unidadeCurricular: 'Biologia' },
    ] as Frequencia[]
    fetchFrequenciasAction.mockResolvedValue(successResult(refreshed))

    const { result } = renderHook(() => useApiFrequencias({ initialFrequencias }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(fetchFrequenciasAction).toHaveBeenCalledTimes(1)
    expect(result.current.frequencias).toEqual(refreshed)
    expect(result.current.error).toBe(false)
    expect(result.current.loading).toBe(false)
  })

  it('should set the error state when the refetch fails', async () => {
    const apiError = { code: 'SERVICE_UNAVAILABLE', message: 'Indisponível', statusCode: 503 }
    fetchFrequenciasAction.mockResolvedValue(failureResult(apiError))

    const { result } = renderHook(() => useApiFrequencias({ initialFrequencias }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Falha ao carregar')
  })

  it('should handle a thrown error from the action', async () => {
    fetchFrequenciasAction.mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useApiFrequencias({ initialFrequencias }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorMessage).toBe('Erro de conexão com o servidor.')
  })
})
