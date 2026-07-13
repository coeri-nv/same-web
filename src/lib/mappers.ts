import type { Curso, Student, StudentEnrollment } from '@/types'
import type { ApiCursoDTO, ApiEstudanteDTO, ApiMatriculaDTO, ApiResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function mapApiCursoToCurso(dto: ApiCursoDTO): Curso {
  return {
    codigo_matriz: String(dto.matrizVinculo),
    duracao_meses: dto.prazoIntegralizacaoSemestres * 6,
    id: dto.id,
    limite_maximo_meses: dto.prazoLimiteIntegralizacaoSemestres * 6,
    nome: dto.nome,
  }
}

export function mapApiEstudanteToStudent(dto: ApiEstudanteDTO): Student {
  const primaryMatricula = dto.matriculas[0]

  return {
    // --- Deprecated convenience fields (derived from first enrollment) ---
    atividade_complementar: primaryMatricula
      ? booleanToProgressString(primaryMatricula.atividadeComplementar)
      : 'Não iniciado',
    campus: '', // Not available from the current API response
    celular: dto.celular ?? '',
    coordenacao: '', // Not available
    curso: primaryMatricula?.curso.nome ?? '',
    cursoId: primaryMatricula?.cursoId ?? '',

    data_de_ingresso: primaryMatricula?.dataIngresso ?? '',
    data_provavel_conclusao: primaryMatricula?.dataProvavelConclusao ?? '',
    email_institucional: dto.email,
    estagio: primaryMatricula ? booleanToProgressString(primaryMatricula.estagio) : 'Não iniciado',
    // --- Identity ---
    id: dto.id,
    integralizacao_porcentagem_disciplinas:
      primaryMatricula?.integralizacaoPorcentagemDisciplinas ?? 0,
    matricula: primaryMatricula?.codigoMatricula ?? '',
    matriz_de_vinculo: primaryMatricula
      ? String(primaryMatricula.curso.prazoLimiteIntegralizacaoSemestres)
      : '',
    nome_estudante: dto.nome,
    nome_social: dto.nomeSocial,
    periodo_entrada: primaryMatricula?.periodoEntrada ?? '',
    polo: '', // Not available
    situacao: primaryMatricula ? mapSituacao(primaryMatricula.situacao) : 'Cursando',
    tcc: primaryMatricula ? booleanToProgressString(primaryMatricula.tcc) : 'Não iniciado',
    ultima_modificacao_status: primaryMatricula?.ultimaModificacaoStatus ?? '',

    // --- Enrollments ---
    vinculos: dto.matriculas.map(mapApiMatriculaToEnrollment),
  }
}

// ---------------------------------------------------------------------------
// Mappers: ApiEstudanteDTO → Student
// ---------------------------------------------------------------------------

export function mapApiMatriculaToEnrollment(dto: ApiMatriculaDTO): StudentEnrollment {
  return {
    atividade_complementar: booleanToProgressString(dto.atividadeComplementar),
    coordenacao: '', // Not available from the current API response
    curso: dto.curso.nome,
    cursoId: dto.cursoId,
    data_de_ingresso: dto.dataIngresso,
    data_provavel_conclusao: dto.dataProvavelConclusao ?? '',
    estagio: booleanToProgressString(dto.estagio),
    id: dto.id,
    integralizacao_porcentagem_disciplinas: dto.integralizacaoPorcentagemDisciplinas,
    matriz_de_vinculo: String(dto.curso.prazoLimiteIntegralizacaoSemestres),
    periodo_entrada: dto.periodoEntrada,
    polo: '', // Not available from the current API response
    situacao: mapSituacao(dto.situacao),
    tcc: booleanToProgressString(dto.tcc),
    ultima_modificacao_status: dto.ultimaModificacaoStatus,
  }
}

export function mapApiResponseToCursos(response: ApiResponse<ApiCursoDTO[]>): Curso[] {
  return response.data.map(mapApiCursoToCurso)
}

export function mapApiResponseToStudents(response: ApiResponse<ApiEstudanteDTO[]>): Student[] {
  return response.data.filter((dto) => dto.matriculas.length > 0).map(mapApiEstudanteToStudent)
}

// ---------------------------------------------------------------------------
// Mapper: API paginated response
// ---------------------------------------------------------------------------

function booleanToProgressString(value: boolean): string {
  return value ? 'Concluído' : 'Não iniciado'
}

// ---------------------------------------------------------------------------
// Mapper: ApiCursoDTO → Curso
// ---------------------------------------------------------------------------

function mapSituacao(situacao: string): string {
  // Normalize only known variations — preserve unknown values as-is
  const normalized = situacao.toLowerCase()

  if (normalized === 'concluinte') return 'Concluinte'
  if (normalized === 'trancado' || normalized === 'trancada') return 'Trancado'
  if (normalized === 'cursando') return 'Cursando'

  // Pass through any other situation value unchanged
  // (e.g., 'MATRICULADO', 'JUBILADO', 'EVADIDO', 'TRANSFERIDO', etc.)
  return situacao
}
