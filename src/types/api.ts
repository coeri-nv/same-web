/**
 * Tipagens que representam exatamente a resposta da API para evitar inconsistências entre o backend e o frontend.
 */

export interface ApiCalendarioDTO {
  createdAt: string
  dataFim: string
  dataInicio: string
  id: string
  semestre: string
  updatedAt: string
}

export interface ApiCursoDTO {
  createdAt: string
  id: string
  matrizVinculo: number
  nome: string
  prazoIntegralizacaoSemestres: number
  prazoLimiteIntegralizacaoSemestres: number
  updatedAt: string
}

export interface ApiEstudanteDTO {
  celular: null | string
  createdAt: string
  email: string
  id: string
  matriculas: ApiMatriculaDTO[]
  nome: string
  nomeSocial: null | string
  updatedAt: string
}

export interface ApiImportErrorDTO {
  column: null | string
  error: string
  registration: null | string
  rowNumber: number
  studentName: null | string
  value: null | string
}

export interface ApiImportSummaryDTO {
  coursesCreated: number
  durationMs: number
  errors: ApiImportErrorDTO[]
  filename: string
  processedRows: number
  reportId: string
  status: string
  successRows: number
  totalRows: number
}

export interface ApiMatriculaDTO {
  atividadeComplementar: boolean
  codigoMatricula: string
  createdAt: string
  curso: ApiCursoDTO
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
  ultimaModificacaoStatus: null | string
  updatedAt: string
}

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
  total?: number
}
