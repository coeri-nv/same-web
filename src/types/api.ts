/**
 * Tipagens que representam exatamente a resposta da API (camelCase).
 *
 * Fonte única da verdade para `Curso`, `Student`, `StudentEnrollment`,
 * re-exportados via `@/types` com nomes limpos.
 */

// ---------------------------------------------------------------------------
// Curso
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
// Estudante
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Matrícula (vínculo acadêmico)
// ---------------------------------------------------------------------------

export interface ApiMatriculaDTO {
  atividadeComplementar: boolean
  codigoMatricula: string
  createdAt: string
  curso: ApiCursoDTO
  cursoId: string
  dataIngresso: string
  dataProvavelConclusao: string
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

// ---------------------------------------------------------------------------
// Estrutura de resposta da API
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
  total?: number
}
