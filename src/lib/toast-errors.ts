/**
 * Toast notification helpers for API errors.
 *
 * These functions depend on the `sonner` toast library and should only be
 * imported from client-side code or components.
 *
 * @module toast-errors
 */

import { toast } from 'sonner'

import type { ApiError } from '@/lib/api'

import { formatApiError, type FormattedApiError } from '@/lib/errors'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Options for {@link handleApiError} and {@link showApiErrorToast} */
export interface HandleApiErrorOptions {
  /**
   * Optional action button displayed in the toast (e.g., "Tentar novamente").
   * Only shown when `action.onClick` is provided.
   */
  action?: {
    label: string
    onClick: () => void
  }
  /**
   * Fallback message used when the ApiError has no message.
   * Defaults to "Ocorreu um erro inesperado."
   */
  fallbackMessage?: string
  /**
   * Whether to show a toast notification.
   * Defaults to `true` for {@link handleApiError}.
   * Set to `false` when you only need the formatted error info.
   */
  toast?: boolean
}

// ---------------------------------------------------------------------------
// Unified Handler
// ---------------------------------------------------------------------------

/**
 * Unifies error formatting and optional toast notification in one call.
 *
 * This is the main entry point for handling API errors on the client side.
 * It ALWAYS formats the error into a user-friendly structure and optionally
 * shows a sonner toast notification.
 *
 * Use this when you want to:
 * - Show an error toast with smart defaults
 * - Get the formatted error info for custom UI
 * - Conditionally show toasts based on error type
 *
 * @example
 * ```tsx
 * import { handleApiError } from '@/lib/toast-errors'
 *
 * // Show toast + get formatted info (default)
 * const info = handleApiError(error)
 * console.log(info.title) // "Erro de Validação"
 *
 * // Just get the formatted info, no toast
 * const info = handleApiError(error, { toast: false })
 *
 * // With fallback and retry action
 * const info = handleApiError(error, {
 *   fallbackMessage: 'Erro ao salvar curso',
 *   action: { label: 'Tentar novamente', onClick: retry },
 * })
 *
 * // From an ActionResult
 * if (!result.success) {
 *   handleApiError(result.error, { fallbackMessage: 'Falha ao carregar' })
 * }
 * ```
 */
export function handleApiError(
  error: ApiError | null | undefined,
  options?: HandleApiErrorOptions,
): FormattedApiError {
  const formatted = formatApiError(error, options?.fallbackMessage)

  const shouldToast = options?.toast ?? true

  if (shouldToast) {
    // Build a compact description: title + up to 3 field errors, joined with separator
    const detailLines: string[] = []

    if (formatted.details.length > 0) {
      const shownDetails = formatted.details.slice(0, 3)
      for (const d of shownDetails) {
        detailLines.push(`${d.field}: ${d.message || d.problem}`)
      }
      if (formatted.details.length > 3) {
        detailLines.push(`... e mais ${formatted.details.length - 3} erro(s)`)
      }
    }

    const fullDescription =
      detailLines.length > 0 ? `${formatted.title} · ${detailLines.join(' · ')}` : formatted.title

    toast.error(formatted.message, {
      action: options?.action?.onClick
        ? {
            label: options.action.label,
            onClick: options.action.onClick,
          }
        : undefined,
      description: fullDescription,
      duration: 5_000,
    })
  }

  return formatted
}

// ---------------------------------------------------------------------------
// Toast-only Helper
// ---------------------------------------------------------------------------

/**
 * Shows an error toast notification for the given ApiError and returns the
 * formatted error info.
 *
 * This is equivalent to calling `handleApiError(error, options)` with
 * `toast: true` (the default).
 *
 * @example
 * ```tsx
 * import { showApiErrorToast } from '@/lib/toast-errors'
 *
 * const info = showApiErrorToast(error, {
 *   fallbackMessage: 'Erro ao salvar curso',
 *   action: { label: 'Tentar novamente', onClick: retryCallback },
 * })
 * ```
 */
export function showApiErrorToast(
  error: ApiError | null | undefined,
  options?: HandleApiErrorOptions,
): FormattedApiError {
  return handleApiError(error, options)
}
