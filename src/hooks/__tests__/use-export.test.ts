import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { exportData, handleApiError, toastSuccess } = vi.hoisted(() => ({
  exportData: vi.fn(),
  handleApiError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('@/lib/export', () => ({ exportData }))
vi.mock('@/lib/toast-errors', () => ({ handleApiError }))
vi.mock('sonner', () => ({ toast: { success: toastSuccess } }))

import { useExport } from '../use-export'

interface Row {
  nome: string
}

const config = {
  columns: [{ accessor: (r: Row) => r.nome, header: 'Nome' }],
  data: [{ nome: 'João' }],
  reportKey: 'estudantes',
  title: 'Estudantes',
}

describe('useExport', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    exportData.mockReset()
    handleApiError.mockReset()
    toastSuccess.mockReset()
    consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleSpy.mockRestore()
  })

  it('should export the data and show a success toast', async () => {
    exportData.mockResolvedValue(undefined)

    const { result } = renderHook(() => useExport(config))

    await act(async () => {
      await result.current.handleExport()
    })

    expect(exportData).toHaveBeenCalledTimes(1)
    expect(exportData).toHaveBeenCalledWith(config)

    expect(toastSuccess).toHaveBeenCalledTimes(1)
    const [message, options] = toastSuccess.mock.calls[0] as [
      string,
      { description: string; duration: number },
    ]
    expect(message).toBe('Estudantes exportado com sucesso!')
    expect(options.description).toMatch(/^Arquivo: estudantes-\d{4}-\d{2}-\d{2}\.xlsx$/)
    expect(options.duration).toBe(5_000)

    expect(result.current.loading).toBe(false)
  })

  it('should set loading while the export is in progress', async () => {
    let resolveExport: () => void = () => {}
    exportData.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveExport = resolve
        }),
    )

    const { result } = renderHook(() => useExport(config))

    let promise!: Promise<void>
    act(() => {
      promise = result.current.handleExport()
    })
    expect(result.current.loading).toBe(true)

    await act(async () => {
      resolveExport()
      await promise
    })
    expect(result.current.loading).toBe(false)
  })

  it('should handle export errors via handleApiError', async () => {
    exportData.mockRejectedValue(new Error('Falha ao gerar'))

    const { result } = renderHook(() => useExport(config))

    await act(async () => {
      await result.current.handleExport()
    })

    expect(handleApiError).toHaveBeenCalledTimes(1)
    const [apiError, options] = handleApiError.mock.calls[0] as [
      { code: string; message: string; statusCode: number },
      { fallbackMessage: string },
    ]
    expect(apiError).toMatchObject({
      code: 'UNKNOWN',
      message: 'Falha ao gerar',
      statusCode: 0,
    })
    expect(options).toEqual({ fallbackMessage: 'Erro ao exportar relatório' })

    expect(toastSuccess).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
  })
})
