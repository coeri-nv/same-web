import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApiError } from '../api'

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }))
vi.mock('sonner', () => ({ toast: { error: toastError } }))

import { handleApiError, showApiErrorToast } from '../toast-errors'

interface ToastOptions {
  action?: unknown
  description?: string
  duration: number
}

function toastArgs(): [string, ToastOptions] {
  return toastError.mock.calls[0] as [string, ToastOptions]
}

const validationError: ApiError = {
  code: 'VALIDATION_ERROR',
  details: [{ field: 'nome', message: 'required', problem: 'Nome é obrigatório', value: '' }],
  message: 'Dados inválidos',
  statusCode: 422,
}

// ---------------------------------------------------------------------------
// handleApiError()
// ---------------------------------------------------------------------------
describe('handleApiError', () => {
  beforeEach(() => {
    toastError.mockClear()
  })

  it('should format the error and show a toast by default', () => {
    const info = handleApiError(validationError)

    expect(info.title).toBe('Erro de Validação')
    expect(info.message).toBe('Dados inválidos')
    expect(info.statusCode).toBe(422)

    expect(toastError).toHaveBeenCalledTimes(1)
    const [message, options] = toastArgs()
    expect(message).toBe('Dados inválidos')
    expect(options.duration).toBe(5_000)
    expect(options.description).toBe('Erro de Validação · nome: Nome é obrigatório')
  })

  it('should NOT show a toast when toast: false', () => {
    const info = handleApiError(validationError, { toast: false })

    expect(info.message).toBe('Dados inválidos')
    expect(toastError).not.toHaveBeenCalled()
  })

  it('should cap the toast description at 3 field errors', () => {
    const error: ApiError = {
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'a', message: 'raw a', problem: 'A', value: '' },
        { field: 'b', message: 'raw b', problem: 'B', value: '' },
        { field: 'c', message: 'raw c', problem: 'C', value: '' },
        { field: 'd', message: 'raw d', problem: 'D', value: '' },
        { field: 'e', message: 'raw e', problem: 'E', value: '' },
      ],
      message: 'Erro',
      statusCode: 422,
    }

    handleApiError(error)

    const [, options] = toastArgs()
    expect(options.description).toBe(
      'Erro de Validação · a: A · b: B · c: C · ... e mais 2 erro(s)',
    )
  })

  it('should use the problem as fallback when the detail message is empty', () => {
    const error: ApiError = {
      code: 'VALIDATION_ERROR',
      details: [{ field: 'cpf', message: '', problem: 'format', value: 'x' }],
      message: 'Erro',
      statusCode: 422,
    }

    handleApiError(error)

    const [, options] = toastArgs()
    expect(options.description).toBe('Erro de Validação · cpf: format')
  })

  it('should not build a description when there are no details', () => {
    handleApiError({ code: 'NOT_FOUND', message: 'Não encontrado', statusCode: 404 })

    const [, options] = toastArgs()
    expect(options.description).toBeUndefined()
  })

  it('should include the action only when onClick is provided', () => {
    const onClick = () => {}
    handleApiError(validationError, { action: { label: 'Tentar novamente', onClick } })

    const [, options] = toastArgs()
    expect(options.action).toEqual({ label: 'Tentar novamente', onClick })

    toastError.mockClear()
    handleApiError(validationError, {
      action: { label: 'Sem handler', onClick: undefined as unknown as () => void },
    })
    const [, optionsNoHandler] = toastArgs()
    expect(optionsNoHandler.action).toBeUndefined()
  })

  it('should use the fallback message when the error has no message', () => {
    const info = handleApiError(null, { fallbackMessage: 'Erro ao salvar' })

    expect(info.message).toBe('Erro ao salvar')
    expect(toastError).toHaveBeenCalledWith('Erro ao salvar', expect.anything())
  })
})

// ---------------------------------------------------------------------------
// showApiErrorToast()
// ---------------------------------------------------------------------------
describe('showApiErrorToast', () => {
  beforeEach(() => {
    toastError.mockClear()
  })

  it('should delegate to handleApiError and show a toast', () => {
    const info = showApiErrorToast(validationError)

    expect(info.code).toBe('VALIDATION_ERROR')
    expect(toastError).toHaveBeenCalledTimes(1)
  })
})
