'use client'

import { useCallback, useState } from 'react'

import type { ApiError } from '@/lib/api'
import type { ApiCursoDTO as Curso } from '@/types/api'

import { fetchCursosAction } from '@/lib/actions/cursos'

interface UseApiCursosOptions {
  /** Initial courses data (used for SSR) */
  initialCursos: Curso[]
  /** Structured API error from the initial fetch (null/undefined when it succeeded) */
  initialError?: ApiError | null
}

interface UseApiCursosReturn {
  /** Current courses data (starts as initialCursos, updated after refetch) */
  cursos: Curso[]
  /** Whether there was an error (initial or during refetch) */
  error: boolean
  /** Structured API error with details and field validation info */
  errorDetails: ApiError | null
  /** Simple error message fallback (null when no error) */
  errorMessage: null | string
  /** Whether a refetch is in progress */
  loading: boolean
  /** Refetch courses from the backend without reloading the page */
  refetch: () => Promise<void>
}

/**
 * Hook that manages courses data fetched from the backend via Server Action.
 *
 * Provides client-side refetch capability without a full page reload,
 * along with loading and error states.
 *
 * @example
 * ```tsx
 * const { cursos, loading, error, refetch } = useApiCursos({
 *   initialCursos: serverData,
 *   initialError: fetchResult.error,
 * })
 *
 * // Show error banner with refetch button
 * {error && <button onClick={refetch}>Tentar novamente</button>}
 * ```
 */
export function useApiCursos({
  initialCursos,
  initialError,
}: UseApiCursosOptions): UseApiCursosReturn {
  const [cursos, setCursos] = useState<Curso[]>(initialCursos)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError != null)
  const [errorDetails, setErrorDetails] = useState<ApiError | null>(initialError ?? null)
  const [errorMessage, setErrorMessage] = useState<null | string>(initialError?.message ?? null)

  const refetch = useCallback(async () => {
    setLoading(true)

    try {
      const result = await fetchCursosAction()

      if (result.success) {
        setCursos(result.data)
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

  return { cursos, error, errorDetails, errorMessage, loading, refetch }
}
