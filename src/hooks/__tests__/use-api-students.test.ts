import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiEstudanteDTO as Student } from '@/types/api'

const { fetchStudentsAction } = vi.hoisted(() => ({ fetchStudentsAction: vi.fn() }))
vi.mock('@/lib/actions/students', () => ({ fetchStudentsAction }))

import { useApiStudents } from '../use-api-students'

const initialStudents = [{ id: '1', nome: 'João' }] as Student[]

function failureResult(error: unknown) {
  return { data: [] as Student[], error, errorMessage: 'Falha ao carregar', success: false }
}

function successResult(data: Student[]) {
  return { data, error: null, errorMessage: null, success: true }
}

describe('useApiStudents', () => {
  beforeEach(() => {
    fetchStudentsAction.mockReset()
  })

  it('should start with the initial data and no error', () => {
    const { result } = renderHook(() => useApiStudents({ initialStudents }))

    expect(result.current.students).toEqual(initialStudents)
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
      useApiStudents({ initialError: apiError, initialStudents: [] }),
    )

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Não autorizado')
  })

  it('should update the data on a successful refetch', async () => {
    const refreshed = [{ id: '2', nome: 'Maria' }] as Student[]
    fetchStudentsAction.mockResolvedValue(successResult(refreshed))

    const { result } = renderHook(() => useApiStudents({ initialStudents }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(fetchStudentsAction).toHaveBeenCalledTimes(1)
    expect(result.current.students).toEqual(refreshed)
    expect(result.current.error).toBe(false)
    expect(result.current.errorMessage).toBeNull()
    expect(result.current.loading).toBe(false)
  })

  it('should set the error state when the refetch fails', async () => {
    const apiError = {
      code: 'SERVICE_UNAVAILABLE',
      message: 'Serviço indisponível',
      statusCode: 503,
    }
    fetchStudentsAction.mockResolvedValue(failureResult(apiError))

    const { result } = renderHook(() => useApiStudents({ initialStudents }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorDetails).toEqual(apiError)
    expect(result.current.errorMessage).toBe('Falha ao carregar')
  })

  it('should handle a thrown error from the action', async () => {
    fetchStudentsAction.mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useApiStudents({ initialStudents }))

    await act(async () => {
      await result.current.refetch()
    })

    expect(result.current.error).toBe(true)
    expect(result.current.errorMessage).toBe('Erro de conexão com o servidor.')
  })
})
