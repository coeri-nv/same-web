import type { ApiEstagioDTO as Estagio } from '@/types/api'

/**
 * Status de prazo de um estágio, calculado a partir das datas do relatório:
 *
 * - `futuro`: ainda não começou (data de início no futuro)
 * - `atrasado`: em andamento (sem data de fechamento) com a previsão de
 *   encerramento no passado
 * - `no_prazo`: em andamento com previsão vigente
 * - `finalizado_no_prazo`: fechado até a previsão de encerramento
 * - `finalizado_com_atraso`: fechado depois da previsão de encerramento
 * - `sem_previsao`: sem previsão de encerramento (não há como avaliar o prazo)
 */
export type PrazoEstagio =
  | 'atrasado'
  | 'finalizado_com_atraso'
  | 'finalizado_no_prazo'
  | 'futuro'
  | 'no_prazo'
  | 'sem_previsao'

/** Rótulo exibido no filtro, badge e gráficos (cascata usa o rótulo como valor). */
export const PRAZO_LABELS: Record<PrazoEstagio, string> = {
  atrasado: 'Atrasado',
  finalizado_com_atraso: 'Finalizado com atraso',
  finalizado_no_prazo: 'Finalizado no prazo',
  futuro: 'Futuro',
  no_prazo: 'No prazo',
  sem_previsao: 'Sem previsão',
}

/** Ordenação estável para exibição (cards, donut): o que exige atenção primeiro. */
export const PRAZO_ORDEM: PrazoEstagio[] = [
  'atrasado',
  'finalizado_com_atraso',
  'sem_previsao',
  'no_prazo',
  'finalizado_no_prazo',
  'futuro',
]

/**
 * Opções do filtro "Prazo" — o filtro compara o rótulo derivado de cada
 * estágio, por isso `value` repete o rótulo (mesma regra da cascata).
 * A opção "todos" fica a cargo da FilterBar, via `allLabel`.
 */
export const PRAZO_FILTER_OPTIONS: Array<{ label: string; value: string }> = PRAZO_ORDEM.map(
  (prazo) => ({ label: PRAZO_LABELS[prazo], value: PRAZO_LABELS[prazo] }),
)

/** Contagem por prazo de uma lista de estágios. */
export function contarPorPrazo(
  estagios: readonly Estagio[],
  hoje = hojeISO(),
): Record<PrazoEstagio, number> {
  const contagem: Record<PrazoEstagio, number> = {
    atrasado: 0,
    finalizado_com_atraso: 0,
    finalizado_no_prazo: 0,
    futuro: 0,
    no_prazo: 0,
    sem_previsao: 0,
  }
  for (const estagio of estagios) {
    contagem[getPrazoEstagio(estagio, hoje)]++
  }
  return contagem
}

/**
 * Dias de atraso de um estágio atrasado (dias entre a previsão de
 * encerramento e hoje). Retorna `null` quando o estágio não está atrasado.
 */
export function diasAtrasoEstagio(estagio: Estagio, hoje = hojeISO()): null | number {
  if (getPrazoEstagio(estagio, hoje) !== 'atrasado' || !estagio.dataPrevisaoEncerramento)
    return null

  const previsao = isoParaMs(estagio.dataPrevisaoEncerramento)
  return Math.max(1, Math.round((isoParaMs(hoje) - previsao) / 86_400_000))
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
 * Classifica o prazo de um estágio a partir das datas do relatório:
 *
 * - início no futuro → "Futuro" (independe de fechamento na origem);
 * - finalizado → compara o fechamento com a previsão (no prazo ou com atraso).
 *   Sem previsão não há como afirmar que cumpriu o prazo: fica "Sem previsão";
 * - em andamento sem previsão → "Sem previsão" (não há prazo para comparar);
 * - em andamento com previsão vencida → "Atrasado";
 * - em andamento com previsão vigente → "No prazo".
 *
 * A data de hoje é comparada em ISO `YYYY-MM-DD` no fuso local (ver
 * `hojeISO`), e pode ser injetada para testes.
 */
export function getPrazoEstagio(estagio: Estagio, hoje = hojeISO()): PrazoEstagio {
  const previsao = estagio.dataPrevisaoEncerramento

  if (estagio.dataInicio && estagio.dataInicio > hoje) return 'futuro'

  if (estagio.dataFechamento) {
    if (!previsao) return 'sem_previsao'
    return estagio.dataFechamento > previsao ? 'finalizado_com_atraso' : 'finalizado_no_prazo'
  }

  if (!previsao) return 'sem_previsao'

  return previsao < hoje ? 'atrasado' : 'no_prazo'
}

/** Rótulo do prazo de um estágio (para filtros em cascata e exportação). */
export function getRotuloPrazo(estagio: Estagio): string {
  return PRAZO_LABELS[getPrazoEstagio(estagio)]
}

/**
 * Data de hoje em ISO `YYYY-MM-DD` no fuso local (navegador do usuário), para
 * que o prazo vire no mesmo instante que o calendário que ele vê — em UTC o
 * status mudava até 3h antes da meia-noite no horário de Brasília.
 *
 * Como no SSR o fuso é o do servidor, um deploy em UTC pode renderizar um
 * rótulo diferente do cliente por poucas horas do dia; após a hidratação o
 * valor do navegador prevalece.
 */
export function hojeISO(date = new Date()): string {
  const ano = String(date.getFullYear())
  const mes = String(date.getMonth() + 1).padStart(2, '0')
  const dia = String(date.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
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
 * Resumo de exibição dos prazos, usado pelos cards e pelo gráfico "Estágios por
 * Prazo". As categorias somam o total (nenhum registro conta duas vezes) e
 * diferem de `contarPorPrazo` em dois pontos, de propósito:
 *
 * - **início futuro vence fechamento**: um registro com início no futuro conta
 *   como futuro mesmo que tenha `dataFechamento` (dado inconsistente do
 *   relatório) — ele ainda não começou, então não pode estar concluído;
 * - **fechados sem previsão entram em `finalizados`**, não em `semPrevisao`, que
 *   fica só com os estágios em andamento;
 * - **`fechadosComAtraso` compara as datas direto** (`dataFechamento`
 *   posterior a `dataPrevisaoEncerramento`), e não o status de
 *   `getPrazoEstagio`: assim a proporção é sempre "atrasados / fechados com
 *   data de fechamento", inclusive para o registro inconsistentemente fechado
 *   com início no futuro.
 */
export function resumirPrazosExibicao(estagios: readonly Estagio[], hoje = hojeISO()) {
  const resumo = {
    atrasados: 0,
    fechadosComAtraso: 0,
    finalizados: 0,
    futuros: 0,
    noPrazo: 0,
    semPrevisao: 0,
    total: estagios.length,
  }

  for (const estagio of estagios) {
    const prazo = getPrazoEstagio(estagio, hoje)

    // Início no futuro vem antes de fechamento: registro fechado com início
    // futuro (data inconsistente do relatório) aparece como futuro.
    if (prazo === 'futuro') {
      resumo.futuros++
      continue
    }

    if (estagio.dataFechamento) {
      resumo.finalizados++
      if (
        estagio.dataPrevisaoEncerramento &&
        estagio.dataFechamento > estagio.dataPrevisaoEncerramento
      )
        resumo.fechadosComAtraso++
      continue
    }

    switch (prazo) {
      case 'atrasado':
        resumo.atrasados++
        break
      case 'no_prazo':
        resumo.noPrazo++
        break
      case 'sem_previsao':
        resumo.semPrevisao++
        break
      default:
        // Inalcançável: sem `dataFechamento` não existe status finalizado.
        resumo.finalizados++
    }
  }

  return resumo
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
