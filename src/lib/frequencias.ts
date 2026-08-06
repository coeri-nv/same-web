import type { ApiFrequenciaDTO } from '@/types/api'

/**
 * Limite de faltas para reprovação por frequência.
 *
 * Regra: o estudante é reprovado por falta quando o percentual de faltas
 * acumulado (percentual_faltas_total) ULTRAPASSA 25% — 25% exato NÃO reprova.
 */
export const FALTAS_LIMIT_PERCENT = 25

export interface FaixaFaltas {
  /** Cor hexadecimal usada no gráfico de pizza e na legenda */
  color: string
  /** Se true, o limite inferior é exclusivo — garante continuidade entre faixas */
  exclusiveMin?: boolean
  /** Rótulo completo exibido (ex.: "Ótima (0–5%)") */
  label: string
  /** Limite superior inclusivo (Infinity para a faixa aberta) */
  max: number
  /** Limite inferior (exclusivo quando `exclusiveMin` é true) */
  min: number
  /** Nome curto do nível (ex.: "Ótima", "Reprovado por Falta") */
  nivel: string
  situacao: FaixaSituacao
}

export type FaixaSituacao = 'atencao' | 'normal' | 'reprovado'

/**
 * Faixas do percentual de faltas acumulado (percentual_faltas_total).
 *
 * As faixas são contínuas: cada faixa começa exatamente onde a anterior termina
 * (limite inferior exclusivo), para que nenhum registro fique de fora da
 * distribuição. A faixa "Reprovado por Falta (acima de 25%)" é aberta e estrita
 * (apenas valores acima do limite) — 25% exato permanece na faixa "Crítico (21–25%)" e NÃO reprova.
 */
export const FAIXAS_FALTAS: FaixaFaltas[] = [
  {
    color: '#10b981',
    label: 'Ótima (0–5%)',
    max: 5,
    min: 0,
    nivel: 'Ótima',
    situacao: 'normal',
  },
  {
    color: '#84cc16',
    exclusiveMin: true,
    label: 'Boa (6–10%)',
    max: 10,
    min: 5,
    nivel: 'Boa',
    situacao: 'normal',
  },
  {
    color: '#f59e0b',
    exclusiveMin: true,
    label: 'Atenção (11–15%)',
    max: 15,
    min: 10,
    nivel: 'Atenção',
    situacao: 'atencao',
  },
  {
    color: '#f97316',
    exclusiveMin: true,
    label: 'Alerta (16–20%)',
    max: 20,
    min: 15,
    nivel: 'Alerta',
    situacao: 'atencao',
  },
  {
    color: '#ea580c',
    exclusiveMin: true,
    label: 'Crítico (21–25%)',
    max: 25,
    min: 20,
    nivel: 'Crítico',
    situacao: 'atencao',
  },
  {
    color: '#ef4444',
    exclusiveMin: true,
    label: `Reprovado por Falta (acima de ${FALTAS_LIMIT_PERCENT}%)`,
    max: Number.POSITIVE_INFINITY,
    min: FALTAS_LIMIT_PERCENT,
    nivel: 'Reprovado por Falta',
    situacao: 'reprovado',
  },
]

/** Campos de `ApiFrequenciaDTO` que podem ser cruzados com o curso via `cursoId`. */
export type CampoDistintoPorCurso = 'classe' | 'professor' | 'unidadeCurricular'

/**
 * Conta quantas disciplinas estão reprovadas por frequência.
 * Cada registro representa uma disciplina de um estudante — portanto, um
 * registro com percentual_faltas_total acima do limite é uma disciplina reprovada.
 */
export function countReprovadoPorFalta(frequencias: ReadonlyArray<ApiFrequenciaDTO>): number {
  return frequencias.filter((f) => isReprovadoPorFalta(f.percentualFaltasTotal ?? 0)).length
}

/**
 * Conta disciplinas reprovadas por frequência agrupadas por uma chave
 * (ex.: turma, professor, disciplina), usando a mesma regra de reprovação.
 *
 * @returns Mapa chave → quantidade de disciplinas reprovadas por falta naquele grupo.
 */
export function countReprovadoPorFaltaPorChave<K extends string>(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  getKey: (frequencia: ApiFrequenciaDTO) => K,
): Map<K, number> {
  const map = new Map<K, number>()
  for (const f of frequencias) {
    if (isReprovadoPorFalta(f.percentualFaltasTotal ?? 0)) {
      const key = getKey(f)
      map.set(key, (map.get(key) ?? 0) + 1)
    }
  }
  return map
}

/** Disciplinas (unidades curriculares) distintas de um curso. */
export function getDisciplinasPorCurso(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  cursoId: string,
): Set<string> {
  return getValoresDistintosPorCurso(frequencias, cursoId, 'unidadeCurricular')
}

/** Professores distintos de um curso. */
export function getProfessoresPorCurso(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  cursoId: string,
): Set<string> {
  return getValoresDistintosPorCurso(frequencias, cursoId, 'professor')
}

/** Situações de unidade curricular distintas presentes nos registros. */
export function getSituacoesUC(frequencias: ReadonlyArray<ApiFrequenciaDTO>): Set<string> {
  const set = new Set<string>()
  for (const f of frequencias) {
    set.add(f.situacaoUC)
  }
  return set
}

/** Turmas (classes) distintas de um curso. */
export function getTurmasPorCurso(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  cursoId: string,
): Set<string> {
  return getValoresDistintosPorCurso(frequencias, cursoId, 'classe')
}

/**
 * Retorna os valores distintos de um campo para um curso.
 *
 * Cada registro de frequência traz o próprio `cursoId` da API, então o
 * cruzamento é confiável: um valor pertence ao curso quando existe ao menos
 * um registro com esse cursoId.
 */
export function getValoresDistintosPorCurso(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  cursoId: string,
  campo: CampoDistintoPorCurso,
): Set<string> {
  const set = new Set<string>()
  for (const f of frequencias) {
    // `classe` é null-ável no contrato — valores nulos são ignorados
    const valor = f[campo]
    if (f.cursoId === cursoId && valor !== null) set.add(valor)
  }
  return set
}

/**
 * Verifica se um percentual de faltas acumulado configura reprovação por frequência.
 * Critério estrito: apenas valores ACIMA de 25% reprovam (25% exato não reprova).
 */
export function isReprovadoPorFalta(percentualFaltasTotal: number): boolean {
  return percentualFaltasTotal > FALTAS_LIMIT_PERCENT
}

/**
 * Verifica se um percentual de faltas acumulado pertence a uma faixa.
 * Faixas com `exclusiveMin` não incluem o limite inferior (continuidade);
 * a faixa "Acima de 25" é estrita (apenas valores acima do limite).
 */
export function percentualEmFaixaFaltas(
  percentualFaltasTotal: number,
  faixa: FaixaFaltas,
): boolean {
  if (faixa.max === Number.POSITIVE_INFINITY) return percentualFaltasTotal > faixa.min
  if (faixa.exclusiveMin) {
    return percentualFaltasTotal > faixa.min && percentualFaltasTotal <= faixa.max
  }
  return percentualFaltasTotal >= faixa.min && percentualFaltasTotal <= faixa.max
}
