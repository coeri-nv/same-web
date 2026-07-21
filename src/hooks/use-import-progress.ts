'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

interface UseImportProgressOptions {
  /** Decay constant for phase 3 curve (ms). Default: 15000 */
  decayConstant?: number
  /** Estimated processing phase duration (ms). Default: 8000 */
  processDurationMs?: number
  /** How often to cycle tips (ms). Default: 4500 */
  tipCycleMs?: number
  /** Array of tips to cycle through during import */
  tips?: string[]
  /** Estimated upload phase duration (ms). Default: 2000 */
  uploadDurationMs?: number
}

interface UseImportProgressReturn {
  /** Set progress to 100% and status to "Concluído". Fires onComplete callback. */
  completeProgress: () => void
  /** Index of the current tip */
  currentTipIndex: number
  /** Start timestamp for elapsed time display */
  importStartTime: number | undefined
  /** Whether the import is currently running */
  isUploading: boolean
  /** Manually set progress and status text */
  setProgress: (progress: number, text: string) => void
  /** Start the progress simulation. Call when starting the actual upload. */
  startProgress: () => void
  /** Current status text */
  statusText: string
  /** Stop the progress simulation (e.g. on error or finish). */
  stopProgress: () => void
  /** Current progress value (0–100) */
  uploadProgress: number
}

/**
 * Hook that manages import progress simulation with 3 phases:
 * 1. Upload (0–50%): Simulates file upload
 * 2. Processing (50–90%): Simulates server processing
 * 3. Decay (90→99%): Asymptotic curve that never freezes
 *
 * Also handles rotating tips during the import.
 *
 * @example
 * ```tsx
 * const { isUploading, uploadProgress, statusText, startProgress } = useImportProgress({
 *   tips: MEAS_TIPS,
 * })
 *
 * async function handleImport() {
 *   startProgress()
 *   try {
 *     const result = await api.import()
 *     completeProgress()
 *   } catch {
 *     stopProgress()
 *   }
 * }
 * ```
 */
export function useImportProgress(options: UseImportProgressOptions = {}): UseImportProgressReturn {
  const {
    decayConstant = 15_000,
    processDurationMs = 8_000,
    tipCycleMs = 4_500,
    tips,
    uploadDurationMs = 2_000,
  } = options

  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [statusText, setStatusText] = useState('')
  const [currentTipIndex, setCurrentTipIndex] = useState(0)
  const [importStartTime, setImportStartTime] = useState<number>()

  const progressTimerRef = useRef<null | ReturnType<typeof setInterval>>(null)

  // ── Start progress simulation ──

  const startProgress = useCallback(() => {
    const now = Date.now()
    setIsUploading(true)
    setUploadProgress(0)
    setCurrentTipIndex(0)
    setImportStartTime(now)
    setStatusText('Enviando arquivo...')

    progressTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - now

      if (elapsed < uploadDurationMs) {
        // Phase 1: upload (0% → 50%)
        const pct = Math.round((elapsed / uploadDurationMs) * 50)
        setUploadProgress(pct)
        setStatusText('Enviando arquivo...')
      } else if (elapsed < uploadDurationMs + processDurationMs) {
        // Phase 2: server processing (50% → 90%)
        const processingElapsed = elapsed - uploadDurationMs
        const pct = Math.round(50 + (processingElapsed / processDurationMs) * 40)
        setUploadProgress(pct)
        setStatusText('Processando...')
      } else {
        // Phase 3: decaying progress (90% → 99%)
        // Approaches 99% asymptotically so the bar never freezes
        const overshoot = elapsed - uploadDurationMs - processDurationMs
        const pct = Math.round(90 + 9 * (1 - Math.exp(-overshoot / decayConstant)))
        setUploadProgress(Math.min(99, Math.max(90, pct)))
        setStatusText('Finalizando...')
      }
    }, 200)
  }, [uploadDurationMs, processDurationMs, decayConstant])

  // ── Stop progress ──

  const stopProgress = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
    setIsUploading(false)
    setUploadProgress(0)
    setImportStartTime(undefined)
    setStatusText('')
  }, [])

  // ── Complete progress (100%) ──

  const completeProgress = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
    setUploadProgress(100)
    setStatusText('Importação concluída!')
  }, [])

  // ── Set progress manually ──

  const setProgress = useCallback((progress: number, text: string) => {
    setUploadProgress(progress)
    setStatusText(text)
  }, [])

  // ── Cleanup on unmount ──

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current)
      }
    }
  }, [])

  // ── Rotating tips ──

  const tipTimerRef = useRef<null | ReturnType<typeof setInterval>>(null)

  useEffect(() => {
    if (isUploading && tips && tips.length > 0) {
      tipTimerRef.current = setInterval(() => {
        setCurrentTipIndex((prev) => (prev + 1) % tips.length)
      }, tipCycleMs)
    }

    return () => {
      if (tipTimerRef.current) {
        clearInterval(tipTimerRef.current)
        tipTimerRef.current = null
      }
    }
  }, [isUploading, tips, tipCycleMs])

  return {
    completeProgress,
    currentTipIndex,
    importStartTime,
    isUploading,
    setProgress,
    startProgress,
    statusText,
    stopProgress,
    uploadProgress,
  }
}
