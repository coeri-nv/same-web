'use client'

import { useCallback, useState } from 'react'

import type { ApiError } from '@/lib/api'
import type { CalendarioSemestre } from '@/types'

import { fetchCalendariosAction } from '@/lib/actions/calendarios'

interface UseApiCalendariosOptions {
  initialCalendarios: CalendarioSemestre[]
  initialError?: boolean
}

interface UseApiCalendariosReturn {
  calendarios: CalendarioSemestre[]
  error: boolean
  errorDetails: ApiError | null
  errorMessage: null | string
  loading: boolean
  refetch: () => Promise<void>
}

/**
 * Hook that manages calendários data fetched from the backend via Server Action.
 *
 * Provides client-side refetch capability without a full page reload,
 * along with loading and error states.
 */
export function useApiCalendarios({
  initialCalendarios,
  initialError,
}: UseApiCalendariosOptions): UseApiCalendariosReturn {
  const [calendarios, setCalendarios] = useState<CalendarioSemestre[]>(initialCalendarios)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(initialError ?? false)
  const [errorDetails, setErrorDetails] = useState<ApiError | null>(null)
  const [errorMessage, setErrorMessage] = useState<null | string>(
    initialError ? 'Não foi possível carregar os calendários inicialmente.' : null,
  )

  const refetch = useCallback(async () => {
    setLoading(true)

    try {
      const result = await fetchCalendariosAction()

      if (result.success) {
        setCalendarios(result.data)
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

  return { calendarios, error, errorDetails, errorMessage, loading, refetch }
}
