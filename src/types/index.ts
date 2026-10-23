// Alerta — tipos de alerta/monitoramento
export interface AlertaEstudante {
  motivo: string
  nivel: AlertaNivel
  studentId: string
}

export type AlertaNivel = 'Alto' | 'Baixo' | 'Médio'

// Calendário
export interface CalendarioSemestre {
  data_fim: string
  data_inicio: string
  id: string
  nome: string
}

// StudentSituation — union type para estilização de badges
export type StudentSituation =
  | 'Aluno especial'
  | 'Concluído'
  | 'Desligado'
  | 'Em curso'
  | 'Evadido'
  | 'Integralizado em fase escolar'
  | 'Ouvinte'
  | 'Regime domiciliar'
  | 'Trancado'
