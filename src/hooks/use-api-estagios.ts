'use client'

import { useCallback, useState } from 'react'

import type { ApiError } from '@/lib/api'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { fetchEstagiosAction } from '@/lib/actions/estagios'

interface UseApiEstagiosOptions {
  /** Structured API error from the initial fetch (null/undefined when it succeeded) */
  initialError?: ApiError | null
  /** Initial estágios data (used for SSR) */
  initialEstagios: Estagio[]
}

interface UseApiEstagiosReturn {
  /** Whether there was an error (initial or during refetch) */
  error: boolean
  /** Structured API error with details and field validation info */
  errorDetails: ApiError | null
  /** Simple error message fallback (null when no error) */
  errorMessage: null | string
  /** Current estágios data (starts as initialEstagios, updated after refetch) */
  estagios: Estagio[]
  /** Whether a refetch is in progress */
  loading: boolean
  /** Refetch estágios from the backend without reloading the page */
  refetch: () => Promise<void>
}

/**
 * Hook that manages estágios data fetched from the backend via Server Action.
 *
 * Provides client-side refetch capability without a full page reload,
 * along with loading and error states.
 *
 * @example
 * ```tsx
 * const { estagios, loading, error, refetch } = useApiEstagios({
 *   initialEstagios: serverData,
 *   initialError: fetchResult.error,
 * })
 *
 * // Show error banner with refetch button
 * {error && <button onClick={refetch}>Tentar novamente</button>}
 * ```
 */
export function useApiEstagios({
  initialError,
  initialEstagios,
}: UseApiEstagiosOptions): UseApiEstagiosReturn {
  const [estagios, setEstagios] = useState<Estagio[]>(initialEstagios)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError != null)
  const [errorDetails, setErrorDetails] = useState<ApiError | null>(initialError ?? null)
  const [errorMessage, setErrorMessage] = useState<null | string>(initialError?.message ?? null)

  const refetch = useCallback(async () => {
    setLoading(true)

    try {
      const result = await fetchEstagiosAction()

      if (result.success) {
        setEstagios(result.data)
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

  return { error, errorDetails, errorMessage, estagios, loading, refetch }
}
