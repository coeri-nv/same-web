/**
 * Helpers compartilhados de importação de arquivos XLSX.
 *
 * Utilizados pelas server actions (`src/lib/actions/*.ts`) e pelos componentes
 * de importação (`src/components/importacoes/*.tsx`) para manter a validação de
 * colunas, o parsing de erros e o agrupamento de erros consistentes entre
 * matrículas e frequências.
 */
import ExcelJS from 'exceljs'

import type { ApiErrorCode, ApiErrorDetail } from '@/lib/api'
import type { ApiImportErrorDTO } from '@/types/api'

import { mapStatusToMessage } from '@/lib/api'

export interface ColumnErrorGroup {
  column: string
  errors: ApiImportErrorDTO[]
}

export interface GroupedErrors {
  columnGroups: ColumnErrorGroup[]
  validationErrors: ApiImportErrorDTO[]
}

export interface XlsxFileValidation {
  missingColumns: string[]
  totalRows: number
}

/** Agrupa os erros de importação por coluna, separando os erros de validação. */
export function groupErrors(errors: ApiImportErrorDTO[]): GroupedErrors {
  const columnMap = new Map<string, ApiImportErrorDTO[]>()
  const validationErrors: ApiImportErrorDTO[] = []

  for (const error of errors) {
    if (error.column) {
      const existing = columnMap.get(error.column)
      if (existing) {
        existing.push(error)
      } else {
        columnMap.set(error.column, [error])
      }
    } else {
      validationErrors.push(error)
    }
  }

  const columnGroups: ColumnErrorGroup[] = []
  for (const [column, errs] of columnMap) {
    columnGroups.push({ column, errors: errs })
  }

  return { columnGroups, validationErrors }
}

/** Normaliza um cabeçalho de coluna para comparação (minúsculas, sem acentos). */
export function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[\s-]+/g, '_') // spaces/hyphens → underscore
    .replace(/[^a-z0-9_]/g, '') // remove special chars
    .replace(/^_+|_+$/g, '') // trim underscores (ex.: "Situ. Estágio " → "situ_estagio")
}

/**
 * Extrai o erro estruturado da resposta do backend.
 *
 * O backend retorna erros no formato:
 * ```json
 * { "error": { "code": "...", "message": "...", "details": [...], "statusCode": 503 }, "success": false }
 * ```
 *
 * Para erros fatais com rollback, o `details` pode conter:
 * ```json
 * { "rollback": true }  — houve rollback no banco
 * { "rollback": false } — erro antes de qualquer alteração
 * ```
 */
export function parseResponseError(
  body: unknown,
  status: number,
): {
  code: ApiErrorCode
  details?: ApiErrorDetail[]
  message: string
  rollback?: boolean
  statusCode: number
} {
  const fallbackMessage = mapStatusToMessage(status)

  if (!body || typeof body !== 'object') {
    return {
      code: 'SERVICE_UNAVAILABLE',
      message: String(body ?? fallbackMessage),
      statusCode: status,
    }
  }

  const obj = body as Record<string, unknown>
  const rawError = obj.error as Record<string, unknown> | undefined

  if (rawError && typeof rawError === 'object') {
    const code = (rawError.code as string) ?? 'SERVICE_UNAVAILABLE'
    let details: ApiErrorDetail[] | undefined
    let rollback: boolean | undefined

    if (Array.isArray(rawError.details)) {
      details = rawError.details as ApiErrorDetail[]
    } else if (typeof rawError.details === 'object' && rawError.details !== null) {
      // Fatal errors may pass rollback flag in details object
      const detailsObj = rawError.details as Record<string, unknown>
      if (typeof detailsObj.rollback === 'boolean') {
        rollback = detailsObj.rollback
      }
    }

    return {
      code: code as ApiErrorCode,
      details,
      message: (rawError.message as string) ?? fallbackMessage,
      rollback,
      statusCode: (rawError.statusCode as number) ?? status,
    }
  }

  // Fallback: try direct message field
  if (typeof obj.message === 'string') {
    return {
      code: (obj.code as ApiErrorCode) ?? 'SERVICE_UNAVAILABLE',
      message: obj.message,
      statusCode: status,
    }
  }

  return {
    code: 'SERVICE_UNAVAILABLE',
    message: typeof body === 'object' ? JSON.stringify(body) : fallbackMessage,
    statusCode: status,
  }
}

/**
 * Lê a primeira linha de um arquivo XLSX e verifica se todas as colunas
 * obrigatórias existem. Também conta o número de linhas de dados (excluindo o
 * cabeçalho).
 */
export async function validateFileColumns(
  file: File,
  requiredColumns: readonly string[],
): Promise<XlsxFileValidation> {
  const buffer = await file.arrayBuffer()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const worksheet = workbook.worksheets[0]
  if (!worksheet) {
    return { missingColumns: ['Planilha não encontrada no arquivo'], totalRows: 0 }
  }

  const headerRow = worksheet.getRow(1)
  const fileHeaders: string[] = []

  headerRow.eachCell({ includeEmpty: false }, (cell) => {
    const val = cell.value?.toString() ?? ''
    if (val) fileHeaders.push(normalizeHeader(val))
  })

  const normalizedRequired = requiredColumns.map(normalizeHeader)
  const missingColumns = normalizedRequired.filter((col) => !fileHeaders.includes(col))

  // Count data rows (total rows minus header row)
  const totalRows = Math.max(0, worksheet.rowCount - 1)

  return { missingColumns, totalRows }
}
