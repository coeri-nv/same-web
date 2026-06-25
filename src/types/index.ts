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
  atividade_complementar: string
  campus: string
  celular: string
  coordenacao: string
  curso: string
  cursoId: string
  data_de_ingresso: string
  data_provavel_conclusao: string
  email_institucional: string
  estagio: string
  id: string
  integralizacao_porcentagem_disciplinas: number
  matricula: string
  matriz_de_vinculo: string
  nome_estudante: string
  nome_social: string
  periodo_entrada: string
  polo: string
  situacao: StudentSituation
  tcc: string
  ultima_modificacao_status: string
}

export type StudentSituation =
  | 'Concluinte'
  | 'Cursando'
  | 'Evadido'
  | 'Formado'
  | 'Jubilado'
  | 'Trancado'
