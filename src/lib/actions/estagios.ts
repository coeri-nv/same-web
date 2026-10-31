'use server'

import type { ApiEstagioDTO, ApiEstagiosImportSummaryDTO, ApiResponse } from '@/types/api'

import { apiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { parseResponseError, validateFileColumns } from '@/lib/import-utils'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/**
 * Required column headers in the XLSX import file.
 * Espelham os cabeçalhos do relatório REAL (estagio.xlsx) normalizados para
 * snake_case: as colunas de situação saem como "Situ. Estágio"/"Situ. Curso"
 * (→ "situ_estagio"/"situ_curso") e a carga horária pode vir em coluna SEM
 * cabeçalho — por isso não é validada no cliente (o backend aceita com ou sem
 * título e valida sua presença lá).
 * "campus", "situ_curso" e "acoes" são exigidas mas não persistidas pelo backend.
 */
const REQUIRED_COLUMNS = [
  'acoes',
  'campus',
  'convenio',
  'curso',
  'data_de_inicio',
  'data_de_previsao_de_encerramento',
  'data_fechamento',
  'estudante',
  'id',
  'lancamento_plano_de_atividades_avaliacao',
  'orientador',
  'situ_curso',
  'situ_estagio',
  'tipo',
] as const

/**
 * Server Action that fetches internships (estágios) from the backend API.
 * A tabela de estágios é um snapshot autônomo do relatório de origem.
 */
export async function fetchEstagiosAction(): Promise<ActionResult<ApiEstagioDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiEstagioDTO[]>>(apiRoutes.estagio, {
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

    return createErrorResult(result, 'Erro ao carregar estágios')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that uploads an XLSX file of internships for import.
 * Sends the file as FormData to the backend API.
 *
 * Same flow as `importFrequenciasAction` — the API response has the same
 * summary shape (no `coursesCreated`, like frequências).
 */
export async function importEstagiosAction(
  formData: FormData,
): Promise<ActionResult<{ importSummary?: ApiEstagiosImportSummaryDTO; message: string }>> {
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
    const response = await serverApi.raw(apiRoutes.importacoesEstagios, {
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

    let importSummary: ApiEstagiosImportSummaryDTO | undefined
    if (bodyObj && typeof bodyObj.data === 'object' && bodyObj.data !== null) {
      importSummary = bodyObj.data as ApiEstagiosImportSummaryDTO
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
      importSummary?: ApiEstagiosImportSummaryDTO
      message: string
    }>(err, 'Erro de conexão ao importar estágios')
    // Use the friendly fallback message (not raw "fetch failed") when it's a network error
    if (errorResult.error && errorResult.error.statusCode === 0 && errorResult.errorMessage) {
      errorResult.error.message = errorResult.errorMessage
    }
    return errorResult as ActionResult<{
      importSummary?: ApiEstagiosImportSummaryDTO
      message: string
    }>
  }
}
