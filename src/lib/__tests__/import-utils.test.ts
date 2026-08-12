import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'

import {
  groupErrors,
  normalizeHeader,
  parseResponseError,
  validateFileColumns,
} from '../import-utils'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function createXlsxFile(headers: string[], rows: unknown[][]): Promise<File> {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Sheet1')
  worksheet.addRow(headers)
  for (const row of rows) {
    worksheet.addRow(row)
  }
  const buffer = await workbook.xlsx.writeBuffer()
  return new File([buffer], 'teste.xlsx')
}

async function createXlsxWithoutSheets(): Promise<File> {
  const workbook = new ExcelJS.Workbook()
  const buffer = await workbook.xlsx.writeBuffer()
  return new File([buffer], 'teste.xlsx')
}

// =========================================================================
// normalizeHeader()
// =========================================================================
describe('normalizeHeader', () => {
  it('should lowercase the header', () => {
    expect(normalizeHeader('Campus')).toBe('campus')
    expect(normalizeHeader('NOME_ESTUDANTE')).toBe('nome_estudante')
  })

  it('should remove accents', () => {
    expect(normalizeHeader('Situação UC')).toBe('situacao_uc')
    expect(normalizeHeader('Coordenação')).toBe('coordenacao')
  })

  it('should convert spaces and hyphens to underscores', () => {
    expect(normalizeHeader('data de ingresso')).toBe('data_de_ingresso')
    expect(normalizeHeader('E-mail Institucional')).toBe('e_mail_institucional')
  })

  it('should normalize email-style headers to a single word', () => {
    expect(normalizeHeader('Email Institucional')).toBe('email_institucional')
  })

  it('should remove special characters', () => {
    expect(normalizeHeader('Coordenacao (TCC)')).toBe('coordenacao_tcc')
    expect(normalizeHeader('percentual_faltas_no_periodo')).toBe('percentual_faltas_no_periodo')
  })

  it('should handle mixed case, accents and separators together', () => {
    expect(normalizeHeader('Percentual de Faltas no Período')).toBe(
      'percentual_de_faltas_no_periodo',
    )
  })
})

// =========================================================================
// parseResponseError()
// =========================================================================
describe('parseResponseError', () => {
  it('should fall back to the status message for null body', () => {
    const result = parseResponseError(null, 404)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('Recurso não encontrado')
    expect(result.statusCode).toBe(404)
  })

  it('should fall back to the status message for undefined body', () => {
    const result = parseResponseError(undefined, 503)
    expect(result.message).toBe('Serviço temporariamente indisponível')
    expect(result.statusCode).toBe(503)
  })

  it('should use an empty message for empty string bodies', () => {
    const result = parseResponseError('', 400)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('')
    expect(result.statusCode).toBe(400)
  })

  it('should stringify numeric falsy bodies', () => {
    const result = parseResponseError(0, 400)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('0')
    expect(result.statusCode).toBe(400)
  })

  it('should use the raw text as message for string bodies', () => {
    const result = parseResponseError('Servidor fora do ar', 503)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('Servidor fora do ar')
    expect(result.statusCode).toBe(503)
  })

  it('should parse the wrapped API error format', () => {
    const result = parseResponseError(
      {
        error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos', statusCode: 422 },
        success: false,
      },
      422,
    )
    expect(result.code).toBe('VALIDATION_ERROR')
    expect(result.message).toBe('Dados inválidos')
    expect(result.statusCode).toBe(422)
    expect(result.rollback).toBeUndefined()
  })

  it('should parse field-level error details', () => {
    const result = parseResponseError(
      {
        error: {
          code: 'VALIDATION_ERROR',
          details: [{ field: 'matricula', message: 'inválida', problem: 'format', value: 'x' }],
          message: 'Erro de validação',
          statusCode: 422,
        },
        success: false,
      },
      422,
    )
    expect(result.details).toHaveLength(1)
    expect(result.details?.[0]?.field).toBe('matricula')
    expect(result.rollback).toBeUndefined()
  })

  it('should extract rollback flag from details object', () => {
    const result = parseResponseError(
      {
        error: {
          code: 'INTERNAL_ERROR',
          details: { rollback: true },
          message: 'Falha',
          statusCode: 500,
        },
        success: false,
      },
      500,
    )
    expect(result.rollback).toBe(true)
    expect(result.details).toBeUndefined()
  })

  it('should extract rollback false from details object', () => {
    const result = parseResponseError(
      {
        error: {
          code: 'INTERNAL_ERROR',
          details: { rollback: false },
          message: 'Falha',
          statusCode: 500,
        },
        success: false,
      },
      500,
    )
    expect(result.rollback).toBe(false)
  })

  it('should leave rollback undefined when details has no rollback flag', () => {
    const result = parseResponseError(
      {
        error: {
          code: 'INTERNAL_ERROR',
          details: { motivo: 'falha genérica' },
          message: 'Falha',
          statusCode: 500,
        },
        success: false,
      },
      500,
    )
    expect(result.code).toBe('INTERNAL_ERROR')
    expect(result.message).toBe('Falha')
    expect(result.rollback).toBeUndefined()
    expect(result.details).toBeUndefined()
  })

  it('should fall back to the status message when the error has no message', () => {
    const result = parseResponseError({ error: { code: 'CONFLICT', statusCode: 409 } }, 409)
    expect(result.code).toBe('CONFLICT')
    expect(result.message).toBe('Conflito ao processar a requisição')
  })

  it('should default the code when the error has no code', () => {
    const result = parseResponseError({ error: { message: 'Erro', statusCode: 400 } }, 400)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('Erro')
  })

  it('should use the response status when the error has no statusCode', () => {
    const result = parseResponseError(
      { error: { code: 'NOT_FOUND', message: 'Não encontrado' } },
      404,
    )
    expect(result.statusCode).toBe(404)
  })

  it('should parse a flat message body', () => {
    const result = parseResponseError({ message: 'Erro simples' }, 400)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('Erro simples')
    expect(result.statusCode).toBe(400)
  })

  it('should parse a flat body with code', () => {
    const result = parseResponseError({ code: 'FORBIDDEN', message: 'Acesso negado' }, 403)
    expect(result.code).toBe('FORBIDDEN')
    expect(result.message).toBe('Acesso negado')
    expect(result.statusCode).toBe(403)
  })

  it('should stringify unknown object bodies', () => {
    const result = parseResponseError({ foo: 'bar' }, 500)
    expect(result.code).toBe('SERVICE_UNAVAILABLE')
    expect(result.message).toBe('{"foo":"bar"}')
    expect(result.statusCode).toBe(500)
  })
})

// =========================================================================
// validateFileColumns()
// =========================================================================
describe('validateFileColumns', () => {
  it('should report missing required columns', async () => {
    const file = await createXlsxFile(['estudante', 'matricula'], [['João', '2024-1']])

    const result = await validateFileColumns(file, ['estudante', 'matricula', 'curso'])

    expect(result.missingColumns).toEqual(['curso'])
    expect(result.totalRows).toBe(1)
  })

  it('should accept files with all required columns (accent-insensitive)', async () => {
    const file = await createXlsxFile(
      ['Estudante', 'Unidade Curricular', 'Matrícula'],
      [
        ['Maria', 'Matemática', '2024-2'],
        ['Ana', 'Física', '2024-3'],
      ],
    )

    const result = await validateFileColumns(file, ['estudante', 'unidade_curricular', 'matricula'])

    expect(result.missingColumns).toEqual([])
    expect(result.totalRows).toBe(2)
  })

  it('should count only data rows, excluding the header', async () => {
    const file = await createXlsxFile(['estudante'], [['a'], ['b'], ['c']])

    const result = await validateFileColumns(file, ['estudante'])

    expect(result.missingColumns).toEqual([])
    expect(result.totalRows).toBe(3)
  })

  it('should handle files without worksheets', async () => {
    const file = await createXlsxWithoutSheets()

    const result = await validateFileColumns(file, ['estudante'])

    expect(result.missingColumns).toEqual(['Planilha não encontrada no arquivo'])
    expect(result.totalRows).toBe(0)
  })

  it('should ignore empty header cells', async () => {
    const file = await createXlsxFile(['Estudante', '', 'Matrícula'], [['João', '', '2024-1']])

    const result = await validateFileColumns(file, ['estudante', 'matricula'])

    expect(result.missingColumns).toEqual([])
    expect(result.totalRows).toBe(1)
  })
})

// =========================================================================
// groupErrors()
// =========================================================================
describe('groupErrors', () => {
  it('should group errors by column and separate validation errors', () => {
    const errors = [
      {
        column: 'matricula',
        error: 'inválida',
        registration: null,
        rowNumber: 2,
        studentName: null,
        value: null,
      },
      {
        column: 'matricula',
        error: 'duplicada',
        registration: '2024-1',
        rowNumber: 3,
        studentName: 'João',
        value: 'x',
      },
      {
        column: 'curso',
        error: 'não encontrado',
        registration: null,
        rowNumber: 4,
        studentName: null,
        value: null,
      },
      {
        column: null,
        error: 'falha geral',
        registration: null,
        rowNumber: 5,
        studentName: null,
        value: null,
      },
    ]

    const result = groupErrors(errors)

    expect(result.columnGroups).toHaveLength(2)
    expect(result.columnGroups[0]).toEqual({
      column: 'matricula',
      errors: [errors[0], errors[1]],
    })
    expect(result.columnGroups[1]).toEqual({
      column: 'curso',
      errors: [errors[2]],
    })
    expect(result.validationErrors).toEqual([errors[3]])
  })

  it('should return empty groups when there are no errors', () => {
    const result = groupErrors([])

    expect(result.columnGroups).toEqual([])
    expect(result.validationErrors).toEqual([])
  })
})
