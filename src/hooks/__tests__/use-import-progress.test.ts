import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useImportProgress } from '../use-import-progress'

// Valores padrão do hook (uploadDurationMs = 2000, processDurationMs = 8000,
// decayConstant = 15000, tipCycleMs = 4500)

describe('useImportProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should start with default idle state', () => {
    const { result } = renderHook(() => useImportProgress())

    expect(result.current.isUploading).toBe(false)
    expect(result.current.uploadProgress).toBe(0)
    expect(result.current.statusText).toBe('')
    expect(result.current.currentTipIndex).toBe(0)
    expect(result.current.importStartTime).toBeUndefined()
  })

  it('should simulate the upload phase (0% → 50%)', () => {
    const { result } = renderHook(() => useImportProgress())

    act(() => {
      result.current.startProgress()
    })

    expect(result.current.isUploading).toBe(true)
    expect(result.current.uploadProgress).toBe(0)
    expect(result.current.statusText).toBe('Enviando arquivo...')
    expect(result.current.importStartTime).toBeDefined()

    // Metade do tempo de upload → 25%
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(result.current.uploadProgress).toBe(25)
    expect(result.current.statusText).toBe('Enviando arquivo...')

    // Fim do upload → exatamente 50%
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(result.current.uploadProgress).toBe(50)
    expect(result.current.statusText).toBe('Processando...')
  })

  it('should simulate the processing phase (50% → 90%)', () => {
    const { result } = renderHook(() => useImportProgress())

    act(() => {
      result.current.startProgress()
    })

    // 2s (upload) + 4s de processamento → 50 + (4000/8000)*40 = 70
    act(() => {
      vi.advanceTimersByTime(6_000)
    })
    expect(result.current.uploadProgress).toBe(70)
    expect(result.current.statusText).toBe('Processando...')

    // 2s + 8s → processamento concluído, entra na fase de decaimento
    act(() => {
      vi.advanceTimersByTime(4_000)
    })
    expect(result.current.uploadProgress).toBe(90)
    expect(result.current.statusText).toBe('Finalizando...')
  })

  it('should approach 99% asymptotically in the decay phase without ever exceeding it', () => {
    const { result } = renderHook(() => useImportProgress())

    act(() => {
      result.current.startProgress()
    })
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(result.current.uploadProgress).toBe(90)

    // +1 constante de decaimento: 90 + 9*(1-e^-1) ≈ 95,69 → 96
    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(result.current.uploadProgress).toBe(96)

    // +5 minutos: nunca passa de 99
    act(() => {
      vi.advanceTimersByTime(300_000)
    })
    expect(result.current.uploadProgress).toBe(99)
  })

  it('should rotate tips while uploading', () => {
    const tips = ['Dica A', 'Dica B', 'Dica C']
    const { result } = renderHook(() => useImportProgress({ tips }))

    expect(result.current.currentTipIndex).toBe(0)

    act(() => {
      result.current.startProgress()
    })

    // 1 ciclo (4500ms) → índice 1
    act(() => {
      vi.advanceTimersByTime(4_500)
    })
    expect(result.current.currentTipIndex).toBe(1)

    // +2 ciclos (9000ms) → índice 3 → volta a 0
    act(() => {
      vi.advanceTimersByTime(9_000)
    })
    expect(result.current.currentTipIndex).toBe(0)
  })

  it('should complete with 100% and stop advancing', () => {
    const { result } = renderHook(() => useImportProgress())

    act(() => {
      result.current.startProgress()
    })
    act(() => {
      result.current.completeProgress()
    })

    expect(result.current.uploadProgress).toBe(100)
    expect(result.current.statusText).toBe('Importação concluída!')

    // Intervalo limpo: avançar o tempo não muda mais o progresso
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(result.current.uploadProgress).toBe(100)
  })

  it('should stop and reset the progress state', () => {
    const { result } = renderHook(() => useImportProgress())

    act(() => {
      result.current.startProgress()
    })
    act(() => {
      vi.advanceTimersByTime(1_000)
    })

    act(() => {
      result.current.stopProgress()
    })

    expect(result.current.isUploading).toBe(false)
    expect(result.current.uploadProgress).toBe(0)
    expect(result.current.statusText).toBe('')
    expect(result.current.importStartTime).toBeUndefined()

    // Intervalo limpo: avançar o tempo não reinicia a simulação
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(result.current.uploadProgress).toBe(0)
  })

  it('should allow manual progress updates', () => {
    const { result } = renderHook(() => useImportProgress())

    act(() => {
      result.current.setProgress(42, 'Validando...')
    })

    expect(result.current.uploadProgress).toBe(42)
    expect(result.current.statusText).toBe('Validando...')
  })
})
