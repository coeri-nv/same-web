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

/** Resposta do aceite do convite (usada para o login automático). */
export interface ApiConviteAceitoDTO {
  email: string
  nome: string
}

/** Resposta de criação do convite — o token é retornado apenas uma vez. */
export interface ApiConviteCriadoDTO extends ApiConviteDTO {
  token: string
}

export interface ApiConviteDTO {
  createdAt: string
  criadoPorId: string
  email: string
  expiresAt: string
  id: string
  nome: null | string
  updatedAt: string
  usado: boolean
  usadoEm: null | string
}

/** Resultado da verificação de convite pendente por e-mail (rota pública). */
export interface ApiConvitePendenteDTO {
  email: string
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

export interface ApiEstagioDTO {
  cargaHoraria: null | number
  /** ID externo do relatório de origem — chave de negócio única */
  codigoExterno: number
  convenio: null | string
  createdAt: string
  /** Snapshot: código do curso no relatório (ex.: "098") */
  cursoCodigo: null | string
  /** Snapshot: nome do curso no relatório (sem vínculo com a tabela curso) */
  cursoNome: null | string
  dataFechamento: null | string
  dataInicio: string
  dataPrevisaoEncerramento: null | string
  /** Snapshot: nome do estudante no relatório */
  estudanteNome: null | string
  id: string
  orientador: null | string
  /** Lançamento do plano de atividades avaliação ("Sim" do relatório) */
  planoAtividades: boolean | null
  situacao: string
  tipo: string
  updatedAt: string
}

/**
 * Resumo da importação de estágios.
 * Igual ao da importação de frequências — a tabela de estágios é autônoma,
 * então a API também não retorna `coursesCreated`.
 */
export type ApiEstagiosImportSummaryDTO = Omit<ApiMatriculasImportSummaryDTO, 'coursesCreated'>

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

export interface ApiFrequenciaDTO {
  aulasPeriodo: number
  /** Nullable conforme o contrato da API — classe pode não existir */
  classe: null | string
  createdAt: string
  cursoId: string
  /** Nullable conforme o contrato da API */
  emailInstitucional: null | string
  estudante: {
    /** Código da matrícula do estudante (vindo da matrícula vinculada) */
    codigoMatricula: string
    id: string
    nome: string
  }
  estudanteId: string
  faltas: number
  id: string
  matriculaId: string
  /** Nullable conforme o contrato da API */
  percentualFaltasNoPeriodo: null | number
  /** Nullable conforme o contrato da API */
  percentualFaltasTotal: null | number
  professor: string
  /** Nullable conforme o contrato da API */
  quantidadeAulas: null | number
  situacaoUC: string
  unidadeCurricular: string
  updatedAt: string
}

/**
 * Resumo da importação de frequências.
 * Diferente da importação de matrículas ({@link ApiMatriculasImportSummaryDTO}),
 * a API não retorna o campo `coursesCreated`.
 */
export type ApiFrequenciasImportSummaryDTO = Omit<ApiMatriculasImportSummaryDTO, 'coursesCreated'>

export interface ApiImportErrorDTO {
  column: null | string
  error: string
  registration: null | string
  rowNumber: number
  studentName: null | string
  value: null | string
}

export interface ApiMatriculaDTO {
  /** Situação da atividade complementar (texto livre; null quando não informada) */
  atividadeComplementar: null | string
  codigoMatricula: string
  createdAt: string
  curso: ApiCursoDTO
  cursoId: string
  dataIngresso: string
  dataProvavelConclusao: null | string
  /** Situação do estágio (texto livre; null quando não informada) */
  estagio: null | string
  estudanteId: string
  id: string
  integralizacaoPorcentagemDisciplinas: number
  periodoAtual: number
  periodoEntrada: string
  situacao: string
  /** Situação do TCC (texto livre; null quando não informada) */
  tcc: null | string
  ultimaModificacaoStatus: null | string
  updatedAt: string
}

/**
 * Resumo da importação de matrículas.
 * Específico de matrículas — inclui o campo `coursesCreated`,
 * que não existe no resumo da importação de frequências.
 */
export interface ApiMatriculasImportSummaryDTO {
  coursesCreated: number
  durationMs: number
  errors: ApiImportErrorDTO[]
  filename: string
  processedRows: number
  status: string
  successRows: number
  totalRows: number
}

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
  total?: number
}

export interface ApiUsuarioDTO {
  createdAt: string
  email: string
  emailVerified: boolean
  id: string
  image: null | string
  name: string
  role: string
  updatedAt: string
}
