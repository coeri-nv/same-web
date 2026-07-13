'use client'

import { useCallback, useState } from 'react'

import type { ApiError } from '@/lib/api'
import type { ApiEstudanteDTO as Student } from '@/types/api'

import { fetchStudentsAction } from '@/lib/actions/students'

interface UseApiStudentsOptions {
  /** Whether the initial fetch already had an error */
  initialError?: boolean
  /** Initial students data (used for SSR) */
  initialStudents: Student[]
}

interface UseApiStudentsReturn {
  /** Whether there was an error (initial or during refetch) */
  error: boolean
  /** Structured API error with details and field validation info */
  errorDetails: ApiError | null
  /** Simple error message fallback (null when no error) */
  errorMessage: null | string
  /** Whether a refetch is in progress */
  loading: boolean
  /** Refetch students from the backend without reloading the page */
  refetch: () => Promise<void>
  /** Current students data (starts as initialStudents, updated after refetch) */
  students: Student[]
}

/**
 * Hook that manages students data fetched from the backend via Server Action.
 *
 * Provides client-side refetch capability without a full page reload,
 * along with loading and error states.
 *
 * @example
 * ```tsx
 * const { students, loading, error, refetch } = useApiStudents({
 *   initialStudents: serverData,
 *   initialError: hasError,
 * })
 *
 * // Show error banner with refetch button
 * {error && <button onClick={refetch}>Tentar novamente</button>}
 * ```
 */
export function useApiStudents({
  initialError,
  initialStudents,
}: UseApiStudentsOptions): UseApiStudentsReturn {
  const [students, setStudents] = useState<Student[]>(initialStudents)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError ?? false)
  const [errorDetails, setErrorDetails] = useState<ApiError | null>(null)
  const [errorMessage, setErrorMessage] = useState<null | string>(
    initialError ? 'Não foi possível carregar os dados inicialmente.' : null,
  )

  const refetch = useCallback(async () => {
    setLoading(true)

    try {
      const result = await fetchStudentsAction()

      if (result.success) {
        setStudents(result.data)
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

  return { error, errorDetails, errorMessage, loading, refetch, students }
}
