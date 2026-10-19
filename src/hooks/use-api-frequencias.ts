'use client'

import { useCallback, useState } from 'react'

import type { ApiError } from '@/lib/api'
import type { ApiFrequenciaDTO as Frequencia } from '@/types/api'

import { fetchFrequenciasAction } from '@/lib/actions/frequencias'

interface UseApiFrequenciasOptions {
  /** Structured API error from the initial fetch (null/undefined when it succeeded) */
  initialError?: ApiError | null
  /** Initial frequencies data (used for SSR) */
  initialFrequencias: Frequencia[]
}

interface UseApiFrequenciasReturn {
  /** Whether there was an error (initial or during refetch) */
  error: boolean
  /** Structured API error with details and field validation info */
  errorDetails: ApiError | null
  /** Simple error message fallback (null when no error) */
  errorMessage: null | string
  /** Current frequencies data (starts as initialFrequencias, updated after refetch) */
  frequencias: Frequencia[]
  /** Whether a refetch is in progress */
  loading: boolean
  /** Refetch frequencies from the backend without reloading the page */
  refetch: () => Promise<void>
}

/**
 * Hook that manages frequencies data fetched from the backend via Server Action.
 *
 * Provides client-side refetch capability without a full page reload,
 * along with loading and error states.
 *
 * @example
 * ```tsx
 * const { frequencias, loading, error, refetch } = useApiFrequencias({
 *   initialFrequencias: serverData,
 *   initialError: fetchResult.error,
 * })
 *
 * // Show error banner with refetch button
 * {error && <button onClick={refetch}>Tentar novamente</button>}
 * ```
 */
export function useApiFrequencias({
  initialError,
  initialFrequencias,
}: UseApiFrequenciasOptions): UseApiFrequenciasReturn {
  const [frequencias, setFrequencias] = useState<Frequencia[]>(initialFrequencias)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError != null)
  const [errorDetails, setErrorDetails] = useState<ApiError | null>(initialError ?? null)
  const [errorMessage, setErrorMessage] = useState<null | string>(initialError?.message ?? null)

  const refetch = useCallback(async () => {
    setLoading(true)

    try {
      const result = await fetchFrequenciasAction()

      if (result.success) {
        setFrequencias(result.data)
        setError(false)
        setErrorDetails(null)
        setErrorMessage(null)
      } else {
        setError(true)
        setErrorDetails(result.error)
        setErrorMessage(result.errorMessage)
      }
    } catch {
      setError(true)
      setErrorDetails(null)
      setErrorMessage('Erro de conexão com o servidor.')
    } finally {
      setLoading(false)
    }
  }, [])

  return { error, errorDetails, errorMessage, frequencias, loading, refetch }
}
