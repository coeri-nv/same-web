import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiCursoDTO as Curso } from '@/types/api'

const { fetchCursosAction } = vi.hoisted(() => ({ fetchCursosAction: vi.fn() }))
vi.mock('@/lib/actions/cursos', () => ({ fetchCursosAction }))

import { useApiCursos } from '../use-api-cursos'

const initialCursos = [{ id: '1', nome: 'Engenharia' }] as Curso[]

function failureResult(error: unknown) {
  return { data: [] as Curso[], error, errorMessage: 'Falha ao carregar', success: false }
}

function successResult(data: Curso[]) {
  return { data, error: null, errorMessage: null, success: true }
}

describe('useApiCursos', () => {
  beforeEach(() => {
    fetchCursosAction.mockReset()
  })

  it('should start with the initial data and no error', () => {
    const { result } = renderHook(() => useApiCursos({ initialCursos }))

    expect(result.current.cursos).toEqual(initialCursos)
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
    const { result } = renderHook(() => useApiCursos({ initialCursos: [], initialError: apiError }))

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Não autorizado')
  })

  it('should update the data on a successful refetch', async () => {
    const refreshed = [{ id: '2', nome: 'Direito' }] as Curso[]
    fetchCursosAction.mockResolvedValue(successResult(refreshed))

    const { result } = renderHook(() => useApiCursos({ initialCursos }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(fetchCursosAction).toHaveBeenCalledTimes(1)
    expect(result.current.cursos).toEqual(refreshed)
    expect(result.current.error).toBe(false)
    expect(result.current.loading).toBe(false)
  })

  it('should set the error state when the refetch fails', async () => {
    const apiError = { code: 'NOT_FOUND', message: 'Não encontrado', statusCode: 404 }
    fetchCursosAction.mockResolvedValue(failureResult(apiError))

    const { result } = renderHook(() => useApiCursos({ initialCursos }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Falha ao carregar')
  })

  it('should handle a thrown error from the action', async () => {
    fetchCursosAction.mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useApiCursos({ initialCursos }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorMessage).toBe('Erro de conexão com o servidor.')
  })
})
