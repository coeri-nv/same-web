export interface AlertaEstudante {
  motivo: string
  nivel: AlertaNivel
  studentId: string
}

export type AlertaNivel = 'Alto' | 'Baixo' | 'Médio'

export interface CalendarioSemestre {
  data_fim: string
  data_inicio: string
  id: string
  nome: string
}

export interface Curso {
  campus: string
  coordenacao: string
  duracao_meses: number
  id: string
  limite_maximo_meses: number
  nome: string
  polo: string
}

export interface ImportRecord {
  arquivo: string
  data: string
  id: string
  quantidade_registros: number
  status: 'Concluído' | 'Em andamento' | 'Erro'
}

export interface Student {
  /** @deprecated Use vinculos[].atividade_complementar instead */
  atividade_complementar: string
  /** Convenience fields derived from the primary (first) enrollment */
  campus: string
  /** Basic / personal info - shared across all enrollments */
  celular: string
  /** @deprecated Use vinculos[].coordenacao instead */
  coordenacao: string
  /** @deprecated Use vinculos[].curso instead */
  curso: string
  /** @deprecated Use vinculos[].cursoId instead */
  cursoId: string

  /** @deprecated Use vinculos[].data_de_ingresso instead */
  data_de_ingresso: string

  /** @deprecated Use vinculos[].data_provavel_conclusao instead */
  data_provavel_conclusao: string
  email_institucional: string
  /** @deprecated Use vinculos[].estagio instead */
  estagio: string
  id: string
  /** @deprecated Use vinculos[].integralizacao_porcentagem_disciplinas instead */
  integralizacao_porcentagem_disciplinas: number
  matricula: string
  /** @deprecated Use vinculos[].matriz_de_vinculo instead */
  matriz_de_vinculo: string
  nome_estudante: string
  nome_social: string
  /** @deprecated Use vinculos[].periodo_entrada instead */
  periodo_entrada: string
  /** @deprecated Use vinculos[].polo instead */
  polo: string
  /** @deprecated Use vinculos[].situacao instead */
  situacao: StudentSituation
  /** @deprecated Use vinculos[].tcc instead */
  tcc: string
  /** @deprecated Use vinculos[].ultima_modificacao_status instead */
  ultima_modificacao_status: string
  /** List of course enrollments */
  vinculos: StudentEnrollment[]
}

/**
 * Represents a student's enrollment/bond with a specific course.
 * A student can have multiple enrollments (e.g., changing courses or
 * being enrolled in more than one course simultaneously).
 */
export interface StudentEnrollment {
  atividade_complementar: string
  coordenacao: string
  curso: string
  cursoId: string
  data_de_ingresso: string
  data_provavel_conclusao: string
  estagio: string
  id: string
  integralizacao_porcentagem_disciplinas: number
  matriz_de_vinculo: string
  periodo_entrada: string
  polo: string
  situacao: StudentSituation
  tcc: string
  ultima_modificacao_status: string
}

export type StudentSituation = 'Concluinte' | 'Cursando' | 'Trancado'
