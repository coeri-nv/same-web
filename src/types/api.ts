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
// Curso (versão simplificada usada dentro da matrícula)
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
// Matrícula (vínculo acadêmico)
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

// ---------------------------------------------------------------------------
// Estudante
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Resposta genérica da API
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
  total?: number
}
