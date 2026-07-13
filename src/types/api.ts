/**
 * Tipagens que representam exatamente a resposta da API.
 *
 * - A API retorna camelCase (`nomeSocial`, `dataIngresso`)
 * - Os tipos internos do app usam snake_case (`nome_social`, `data_de_ingresso`)
 * - Esta separação permite mapear (mapper/adaptador) entre os dois mundos
 *   e evita conflitos enquanto o app ainda usa dados mockados.
 */

// ---------------------------------------------------------------------------
// Wrapper genérico de resposta paginada
// ---------------------------------------------------------------------------

export interface ApiCursoDTO {
  createdAt: string
  id: string
  matrizVinculo: number
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
  updatedAt: string
}

// ---------------------------------------------------------------------------
// Curso (rota /curso)
// ---------------------------------------------------------------------------

export interface ApiCursoSimplificadoDTO {
  createdAt: string
  id: string
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
  updatedAt: string
}

// ---------------------------------------------------------------------------
// Curso simplificado (aninhado dentro de matrícula)
// ---------------------------------------------------------------------------

export interface ApiErrorDetail {
  field: string
  message: string
  problem: string
  value: unknown
}

// ---------------------------------------------------------------------------
// Matrícula (vínculo) — aninhada dentro do estudante
// ---------------------------------------------------------------------------

export interface ApiErrorMessage {
  code: string
  details: ApiErrorDetail[]
  message: string
  statusCode: number
}

// ---------------------------------------------------------------------------
// Estudante (rota /estudante) — nota: o campo chama-se `email`, não
// `email_institucional`; `celular` pode vir `null`; `matriculas` substitui
// `vinculos`; `nome` substitui `nome_estudante`; `nomeSocial` substitui
// `nome_social`.
// ---------------------------------------------------------------------------

/**
 * Resposta de erro da API.
 *
 * Exemplo:
 * ```json
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "details": [{ "field": "cursoId", "message": "...", "problem": "...", "value": "..." }],
 *     "message": "Dados inválidos",
 *     "statusCode": 400
 *   },
 *   "success": false
 * }
 * ```
 */
export interface ApiErrorResponse {
  error: ApiErrorMessage
  success: false
}

// ---------------------------------------------------------------------------
// Error response (quando success = false)
// ---------------------------------------------------------------------------

export interface ApiEstudanteDTO {
  celular: null | string
  createdAt: string
  email: string
  id: string
  matriculas: ApiMatriculaDTO[]
  nome: string
  nomeSocial: string
  updatedAt: string
}

export interface ApiMatriculaDTO {
  atividadeComplementar: boolean
  codigoMatricula: string
  createdAt: string
  curso: ApiCursoSimplificadoDTO
  cursoId: string
  dataIngresso: string
  dataProvavelConclusao: null | string
  estagio: boolean
  estudanteId: string
  id: string
  integralizacaoPorcentagemDisciplinas: number
  periodoAtual: number
  periodoEntrada: string
  situacao: string
  tcc: boolean
  ultimaModificacaoStatus: string
  updatedAt: string
}

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
  total?: number
}
