import type { ApiEstagioDTO as Estagio } from '@/types/api'

/**
 * Status de prazo de um estágio, calculado a partir das datas do relatório:
 *
 * - `futuro`: ainda não começou (data de início no futuro)
 * - `atrasado`: em andamento (sem data de fechamento) com a previsão de
 *   encerramento no passado
 * - `em_dia`: iniciado sem atraso, ou já finalizado
 */
export type PrazoEstagio = 'atrasado' | 'em_dia' | 'futuro'

/** Rótulo exibido no filtro, badge e gráficos (cascata usa o rótulo como valor). */
export const PRAZO_LABELS: Record<PrazoEstagio, string> = {
  atrasado: 'Atrasado',
  em_dia: 'Em dia',
  futuro: 'Futuro',
}

/** Ordenação estável para exibição (cards, donut): atrasados primeiro. */
export const PRAZO_ORDEM: PrazoEstagio[] = ['em_dia', 'atrasado', 'futuro']

/** Contagem por prazo de uma lista de estágios. */
export function contarPorPrazo(estagios: readonly Estagio[]): Record<PrazoEstagio, number> {
  const contagem: Record<PrazoEstagio, number> = {
    atrasado: 0,
    em_dia: 0,
    futuro: 0,
  }
  for (const estagio of estagios) {
    contagem[getPrazoEstagio(estagio)]++
  }
  return contagem
}

/**
 * Classifica o prazo de um estágio. Estágio finalizado (com fechamento) ou em
 * andamento com previsão vigente é "Em dia"; previsão vencida é "Atrasado";
 * início no futuro é "Futuro" (independe do fechamento na origem).
 */
export function getPrazoEstagio(estagio: Estagio): PrazoEstagio {
  const hoje = hojeISO()

  if (estagio.dataInicio > hoje) return 'futuro'

  if (
    !estagio.dataFechamento &&
    estagio.dataPrevisaoEncerramento &&
    estagio.dataPrevisaoEncerramento < hoje
  ) {
    return 'atrasado'
  }

  return 'em_dia'
}

/** Rótulo do prazo de um estágio (para filtros em cascata e exportação). */
export function getRotuloPrazo(estagio: Estagio): string {
  return PRAZO_LABELS[getPrazoEstagio(estagio)]
}

/** Data de hoje em ISO YYYY-MM-DD (UTC, consistente entre servidor e cliente). */
export function hojeISO(): string {
  return new Date().toISOString().split('T')[0]
}
