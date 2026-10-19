import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { CalendarioSemestre } from '@/types'

const { fetchCalendariosAction } = vi.hoisted(() => ({ fetchCalendariosAction: vi.fn() }))
vi.mock('@/lib/actions/calendarios', () => ({ fetchCalendariosAction }))

import { useApiCalendarios } from '../use-api-calendarios'

const initialCalendarios = [
  { data_fim: '2026-04-30', data_inicio: '2026-02-01', id: '1', nome: '2026/1' },
] as CalendarioSemestre[]

function failureResult(error: unknown) {
  return {
    data: [] as CalendarioSemestre[],
    error,
    errorMessage: 'Falha ao carregar',
    success: false,
  }
}

function successResult(data: CalendarioSemestre[]) {
  return { data, error: null, errorMessage: null, success: true }
}

describe('useApiCalendarios', () => {
  beforeEach(() => {
    fetchCalendariosAction.mockReset()
  })

  it('should start with the initial data and no error', () => {
    const { result } = renderHook(() => useApiCalendarios({ initialCalendarios }))

    expect(result.current.calendarios).toEqual(initialCalendarios)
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
      useApiCalendarios({ initialCalendarios: [], initialError: apiError }),
    )

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Não autorizado')
  })

  it('should update the data on a successful refetch', async () => {
    const refreshed = [
      { data_fim: '2026-08-30', data_inicio: '2026-06-01', id: '2', nome: '2026/2' },
    ] as CalendarioSemestre[]
    fetchCalendariosAction.mockResolvedValue(successResult(refreshed))

    const { result } = renderHook(() => useApiCalendarios({ initialCalendarios }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(fetchCalendariosAction).toHaveBeenCalledTimes(1)
    expect(result.current.calendarios).toEqual(refreshed)
    expect(result.current.error).toBe(false)
    expect(result.current.loading).toBe(false)
  })

  it('should set the error state when the refetch fails', async () => {
    const apiError = { code: 'INTERNAL_ERROR', message: 'Erro interno', statusCode: 500 }
    fetchCalendariosAction.mockResolvedValue(failureResult(apiError))

    const { result } = renderHook(() => useApiCalendarios({ initialCalendarios }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Falha ao carregar')
  })

  it('should handle a thrown error from the action', async () => {
    fetchCalendariosAction.mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useApiCalendarios({ initialCalendarios }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorMessage).toBe('Erro de conexão com o servidor.')
  })
})
