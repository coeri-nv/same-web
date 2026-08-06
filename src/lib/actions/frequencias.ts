'use server'

import type { ApiFrequenciaDTO, ApiFrequenciasImportSummaryDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { parseResponseError, validateFileColumns } from '@/lib/import-utils'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/** Required column headers in the XLSX import file */
const REQUIRED_COLUMNS = [
  'estudante',
  'unidade_curricular',
  'situacao_uc',
  'faltas',
  'aulas_periodo',
  'percentual_faltas_no_periodo',
  'quantidade_aulas',
  'percentual_faltas_total',
  'classe',
  'curso',
  'coordenacao',
  'campus',
  'matricula',
  'email_institucional',
  'professor',
] as const

/**
 * Server Action that fetches attendance/frequencies from the backend API.
 */
export async function fetchFrequenciasAction(): Promise<ActionResult<ApiFrequenciaDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiFrequenciaDTO[]>>(apiRoutes.frequencias, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao carregar frequências')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that fetches attendance/frequencies for a single student.
 * Fetches the full list and filters by `estudanteId` (the API does not
 * expose a per-student endpoint).
 */
export async function fetchFrequenciasByStudentAction(
  estudanteId: string,
): Promise<ActionResult<ApiFrequenciaDTO[]>> {
  try {
    const result = await fetchFrequenciasAction()

    if (result.success) {
      return {
        data: result.data.filter((f) => f.estudanteId === estudanteId),
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return result
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that uploads an XLSX file of attendance/frequencies for import.
 * Sends the file as FormData to the backend API.
 *
 * Same flow as `importMatriculasAction` — the only difference in the API
 * response is that `data.coursesCreated` is not present.
 */
export async function importFrequenciasAction(
  formData: FormData,
): Promise<ActionResult<{ importSummary?: ApiFrequenciasImportSummaryDTO; message: string }>> {
  try {
    // Server-side column validation (redundancy — client already validates)
    const file = formData.get('file')
    if (!file || !(file instanceof File)) {
      return {
        data: { message: 'Nenhum arquivo enviado' } as { message: string },
        error: { code: 'BAD_REQUEST' as const, message: 'Nenhum arquivo enviado', statusCode: 400 },
        errorMessage: 'Nenhum arquivo enviado',
        success: false,
      }
    }

    const { missingColumns } = await validateFileColumns(file, REQUIRED_COLUMNS)
    if (missingColumns.length > 0) {
      const message = `Colunas obrigatórias ausentes: ${missingColumns.join(', ')}`
      return {
        data: { message } as { message: string },
        error: {
          code: 'VALIDATION_ERROR' as const,
          message,
          statusCode: 422,
        },
        errorMessage: message,
        success: false,
      }
    }

    // 5-minute timeout for large file uploads (50MB+)
    const response = await serverApi.raw(apiRoutes.importacoesFrequencias, {
      body: formData,
      method: 'POST',
      signal: AbortSignal.timeout(300_000),
    })

    let body: unknown = null
    const contentType = response.headers.get('content-type')
    if (contentType?.includes('application/json')) {
      body = await response.json()
    } else {
      const text = await response.text()
      if (text) body = text
    }

    if (!response.ok) {
      const parsed = parseResponseError(body, response.status)

      return {
        data: { message: parsed.message } as { message: string },
        error: parsed,
        errorMessage: parsed.message,
        success: false,
      }
    }

    const bodyObj = body as null | Record<string, unknown>

    const responseMessage =
      bodyObj && typeof bodyObj === 'object' && 'message' in bodyObj
        ? String(bodyObj.message)
        : 'Importação concluída com sucesso!'

    let importSummary: ApiFrequenciasImportSummaryDTO | undefined
    if (bodyObj && typeof bodyObj.data === 'object' && bodyObj.data !== null) {
      importSummary = bodyObj.data as ApiFrequenciasImportSummaryDTO
    }

    return {
      data: { importSummary, message: responseMessage },
      error: null,
      errorMessage: null,
      success: true,
    }
  } catch (err) {
    // Provide a friendly message when the upload times out
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        data: { message: 'O upload excedeu o tempo limite' } as { message: string },
        error: {
          code: 'UNKNOWN' as const,
          message: 'O upload excedeu o tempo limite. Tente novamente.',
          statusCode: 0,
        },
        errorMessage: 'O upload excedeu o tempo limite. Tente novamente.',
        success: false,
      }
    }

    const errorResult = createCatchErrorResult<{
      importSummary?: ApiFrequenciasImportSummaryDTO
      message: string
    }>(err, 'Erro de conexão ao importar frequências')
    // Use the friendly fallback message (not raw "fetch failed") when it's a network error
    if (errorResult.error && errorResult.error.statusCode === 0 && errorResult.errorMessage) {
      errorResult.error.message = errorResult.errorMessage
    }
    return errorResult as ActionResult<{
      importSummary?: ApiFrequenciasImportSummaryDTO
      message: string
    }>
  }
}
