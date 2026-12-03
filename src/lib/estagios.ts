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
 * Dias de atraso de um estágio atrasado (dias entre a previsão de
 * encerramento e hoje). Retorna `null` quando o estágio não está atrasado.
 */
export function diasAtrasoEstagio(estagio: Estagio): null | number {
  if (getPrazoEstagio(estagio) !== 'atrasado' || !estagio.dataPrevisaoEncerramento) return null

  const hoje = isoParaMs(hojeISO())
  const previsao = isoParaMs(estagio.dataPrevisaoEncerramento)
  return Math.max(1, Math.round((hoje - previsao) / 86_400_000))
}

/**
 * Duração de um estágio em dias: do início ao fechamento efetivo quando
 * existe, ou do início à previsão de encerramento quando ainda em andamento.
 * Retorna `null` quando não dá para calcular (sem previsão e sem fechamento).
 */
export function duracaoEstagioDias(estagio: Estagio): null | number {
  const fim = estagio.dataFechamento ?? estagio.dataPrevisaoEncerramento
  if (!fim) return null

  const inicio = isoParaMs(estagio.dataInicio)
  return Math.max(0, Math.round((isoParaMs(fim) - inicio) / 86_400_000))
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

/**
 * Rótulo do curso de um estágio: prefere o nome do snapshot; cai para o
 * código quando só ele existir; "—" quando ambos estiverem vazios.
 */
export function identificadorCurso(estagio: Estagio): string {
  return estagio.cursoNome ?? estagio.cursoCodigo ?? '—'
}

/** Média arredondada de uma lista de números (ou `null` quando vazia). */
export function mediaArredondada(valores: readonly number[]): null | number {
  if (valores.length === 0) return null
  return Math.round(valores.reduce((acc, v) => acc + v, 0) / valores.length)
}

/**
 * Texto do aviso com a quantidade de estágios deixados fora da contagem de
 * planos pendentes (abas Orientadores e Plano de Atividades): equiparações e
 * convalidações.
 */
export function textoEstagiosForaPlanosPendentes(quantidade: number): string {
  if (quantidade === 0)
    return 'Nenhum estágio do tipo Equiparação ou Convalidação ficou fora da contagem de planos pendentes com os filtros atuais.'

  if (quantidade === 1)
    return '1 estágio do tipo Equiparação ou Convalidação ficou fora da contagem de planos pendentes com os filtros atuais.'

  return `${quantidade} estágios do tipo Equiparação ou Convalidação ficaram fora da contagem de planos pendentes com os filtros atuais.`
}

/**
 * Texto do aviso com a quantidade de estágios deixados de fora da aba
 * Convênios (equiparações e convalidações).
 */
export function textoEstagiosRemovidos(quantidade: number): string {
  if (quantidade === 0)
    return 'Nenhum estágio do tipo Equiparação ou Convalidação foi removido com os filtros atuais.'

  return `${quantidade} estágio${quantidade !== 1 ? 's' : ''} do tipo Equiparação ou Convalidação removido${quantidade !== 1 ? 's' : ''} com os filtros atuais.`
}

/**
 * Tipos de estágio que não entram na contagem de planos pendentes (abas
 * Orientadores e Plano de Atividades) nem aparecem na aba Convênios:
 * equiparações e convalidações não são acompanhadas por plano de atividades
 * nem vinculadas a convênio.
 */
export const TIPOS_IGNORADOS_ORIENTADORES_CONVENIOS = ['Equiparação', 'Convalidação'] as const

/**
 * Indica se o tipo informado fica fora da contagem de planos pendentes (abas
 * Orientadores e Plano de Atividades) e da aba Convênios.
 */
export function tipoIgnoradoOrientadoresConvenios(tipo: string): boolean {
  const normalizado = tipo.trim().toLowerCase()
  return TIPOS_IGNORADOS_ORIENTADORES_CONVENIOS.some((ignorado) =>
    normalizado.includes(ignorado.toLowerCase()),
  )
}

/** Converte uma data ISO "YYYY-MM-DD" em milissegundos UTC (início do dia). */
function isoParaMs(value: string): number {
  const [ano, mes, dia] = value.split('-').map(Number)
  return Date.UTC(ano, (mes ?? 1) - 1, dia ?? 1)
}
