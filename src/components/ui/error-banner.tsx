'use client'

import { AlertTriangle, RefreshCw, XCircle } from 'lucide-react'

import type { ApiError } from '@/lib/api'

import { Button } from '@/components/ui/button'
import { FadeIn } from '@/components/ui/fade-in'
import { formatApiError } from '@/lib/errors'
import { cn } from '@/lib/utils'

interface ErrorBannerProps {
  /** Delay for the FadeIn animation (ms) */
  delay?: number
  /** The parsed API error object (from { error: {...}, success: false }) */
  error?: ApiError | null
  /** Whether a retry is in progress */
  loading?: boolean
  /** Simple error message (used when ApiError is not available) */
  message?: null | string
  /** Callback to retry the failed operation */
  onRetry?: () => void
  /** Custom retry label */
  retryLabel?: string
}

/**
 * Error banner that displays structured API errors with field validation details.
 *
 * Handles two modes:
 * 1. **Structured**: Pass `error` (ApiError) to show code, message, and field details
 * 2. **Simple**: Pass `message` string for plain error messages (e.g., network errors)
 *
 * @example
 * ```tsx
 * // Structured API error
 * <ErrorBanner error={apiError} onRetry={refetch} loading={refetching} />
 *
 * // Simple string error
 * <ErrorBanner message="Erro de conexão" onRetry={() => window.location.reload()} />
 * ```
 */
export function ErrorBanner({
  delay,
  error,
  loading,
  message,
  onRetry,
  retryLabel = 'Tentar novamente',
}: ErrorBannerProps) {
  const displayMessage = error?.message ?? message ?? null

  // Use formatApiError for consistent code-to-title mapping and details
  const formatted = error ? formatApiError(error) : null
  const hasDetails = formatted ? formatted.details.length > 0 : false

  return (
    <FadeIn delay={delay ?? 25}>
      <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/20">
        <div className="mt-0.5 shrink-0">
          {formatted?.code === 'VALIDATION_ERROR' ? (
            <XCircle className="size-5 text-red-500" />
          ) : (
            <AlertTriangle className="size-5 text-red-500" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {/* Error code badge */}
          {formatted?.code && formatted.code !== 'UNKNOWN' && (
            <span className="mb-1 inline-block rounded bg-red-200/60 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-red-700 uppercase dark:bg-red-900/40 dark:text-red-300">
              {formatted.title}
            </span>
          )}

          {/* Main error message */}
          {displayMessage && (
            <p className="text-sm font-medium text-red-800 dark:text-red-300">{displayMessage}</p>
          )}

          {/* Generic fallback when no message */}
          {!displayMessage && (
            <p className="text-sm font-medium text-red-800 dark:text-red-300">
              Ocorreu um erro inesperado.
            </p>
          )}

          {/* Field validation details */}
          {hasDetails && formatted && (
            <div className="mt-2 space-y-1">
              {formatted.details.map((detail, idx) => (
                <div
                  className="flex items-start gap-2 rounded bg-red-100/60 px-2 py-1.5 dark:bg-red-900/20"
                  key={idx}
                >
                  <span className="mt-px shrink-0 font-mono text-[10px] font-semibold text-red-600 uppercase dark:text-red-400">
                    {detail.field}
                  </span>
                  <span className="text-xs text-red-700 dark:text-red-300">
                    {detail.message || detail.problem}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Status code hint */}
          {error?.statusCode != null && error.statusCode > 0 && (
            <p className="mt-1 text-[10px] text-red-500/60 dark:text-red-400/50">
              Status {error.statusCode}
            </p>
          )}
        </div>

        {/* Retry button */}
        {onRetry && (
          <Button
            className="shrink-0 gap-1.5 text-xs"
            disabled={loading}
            onClick={onRetry}
            size="sm"
            variant="outline"
          >
            <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
            {loading ? 'Recarregando...' : retryLabel}
          </Button>
        )}
      </div>
    </FadeIn>
  )
}
