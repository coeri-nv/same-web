'use server'

import type { ApiEstudanteDTO, ApiMatriculasImportSummaryDTO, ApiResponse } from '@/types/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { parseResponseError, validateFileColumns } from '@/lib/import-utils'

import { type ActionResult, createCatchErrorResult, createErrorResult } from './helpers'

/** Required column headers in the XLSX import file */
const REQUIRED_COLUMNS = [
  'campus',
  'polo',
  'coordenacao',
  'curso',
  'nome_estudante',
  'nome_social',
  'situacao',
  'celular',
  'email_institucional',
  'data_de_ingresso',
  'periodo_entrada',
  'data_provavel_conclusao',
  'matricula',
  'matriz_de_vinculo',
  'integralizacao_porcentagem_disciplinas',
  'tcc',
  'estagio',
  'atividade_complementar',
  'periodo_atual',
  'ultima_modificacao_status',
] as const

/**
 * Server Action that fetches a single student by ID.
 * Tries fetching by ID first; falls back to searching the full list.
 * Returns `null` data when the student is not found (404).
 */
export async function fetchStudentByIdAction(
  id: string,
): Promise<ActionResult<ApiEstudanteDTO | null>> {
  try {
    // Try direct fetch by ID first
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO>>(
      dynamicApiRoutes.estudantePorId(id),
      { cache: 'no-store' },
    )

    if (result.ok && result.data) {
      return {
        data: result.data.data,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    // Fallback: fetch the full list and search by ID
    const listResult = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (listResult.ok && listResult.data) {
      const student = listResult.data.data.find((s) => s.id === id) ?? null

      return {
        data: student,
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(listResult, 'Falha ao carregar perfil do estudante')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that fetches students from the backend API.
 * Types now match exactly — ApiEstudanteDTO is the same shape as Student.
 */
export async function fetchStudentsAction(): Promise<ActionResult<ApiEstudanteDTO[]>> {
  try {
    const result = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
      cache: 'no-store',
    })

    if (result.ok && result.data) {
      return {
        data: result.data.data.filter((dto) => dto.matriculas.length > 0),
        error: null,
        errorMessage: null,
        success: true,
      }
    }

    return createErrorResult(result, 'Erro ao carregar estudantes')
  } catch (err) {
    return createCatchErrorResult(err, 'Erro de conexão com o servidor')
  }
}

/**
 * Server Action that uploads an XLSX file of student enrollments for import.
 * Sends the file as FormData to the backend API.
 */
export async function importMatriculasAction(
  formData: FormData,
): Promise<ActionResult<{ importSummary?: ApiMatriculasImportSummaryDTO; message: string }>> {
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
    const response = await serverApi.raw(apiRoutes.importacoesMatriculas, {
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

    let importSummary: ApiMatriculasImportSummaryDTO | undefined
    if (bodyObj && typeof bodyObj.data === 'object' && bodyObj.data !== null) {
      importSummary = bodyObj.data as ApiMatriculasImportSummaryDTO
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
      importSummary?: ApiMatriculasImportSummaryDTO
      message: string
    }>(err, 'Erro de conexão ao importar matrículas')
    // Use the friendly fallback message (not raw "fetch failed") when it's a network error
    if (errorResult.error && errorResult.error.statusCode === 0 && errorResult.errorMessage) {
      errorResult.error.message = errorResult.errorMessage
    }
    return errorResult as ActionResult<{
      importSummary?: ApiMatriculasImportSummaryDTO
      message: string
    }>
  }
}
