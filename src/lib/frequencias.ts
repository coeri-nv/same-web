import type { ApiFrequenciaDTO } from '@/types/api'

import {
  type FiltroCascataCampo,
  getFiltrosCascataOptions,
  sanitizeFiltrosCascata,
} from '@/lib/cascata'

/**
 * Limite de faltas para reprovação por frequência.
 *
 * Regra: o estudante é reprovado por frequência quando o percentual de faltas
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
  /** Nome curto do nível (ex.: "Ótima", "Reprovado por Frequência") */
  nivel: string
  situacao: FaixaSituacao
}

export type FaixaSituacao = 'atencao' | 'normal' | 'reprovado'

/**
 * Faixas do percentual de faltas acumulado (percentual_faltas_total).
 *
 * As faixas são contínuas: cada faixa começa exatamente onde a anterior termina
 * (limite inferior exclusivo), para que nenhum registro fique de fora da
 * distribuição. A faixa "Reprovado por Frequência (acima de 25%)" é aberta e estrita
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
    label: `Reprovado por Frequência (acima de ${FALTAS_LIMIT_PERCENT}%)`,
    max: Number.POSITIVE_INFINITY,
    min: FALTAS_LIMIT_PERCENT,
    nivel: 'Reprovado por Frequência',
    situacao: 'reprovado',
  },
]

/**
 * Opções do filtro por faixa de faltas: uma por faixa de `FAIXAS_FALTAS`, com
 * o limite inferior da faixa como valor (chave estável usada na URL).
 */
export const FAIXAS_FALTAS_FILTRO = FAIXAS_FALTAS.map((faixa) => ({
  label: faixa.label,
  value: String(faixa.min),
}))

/** Campos de `ApiFrequenciaDTO` que podem ser cruzados com o curso via `cursoId`. */
export type CampoDistintoPorCurso = 'classe' | 'professor' | 'unidadeCurricular'

/**
 * Valores atuais dos filtros da página de Frequências usados no cruzamento em
 * cascata. O valor `'all'` representa "sem filtro" para cada campo.
 */
export type FrequenciasFiltrosCascataInput = {
  classe: string
  curso: string
  disciplina: string
  periodo: string
  professor: string
  situacao: string
}

/** Conjuntos de valores válidos para cada filtro (exceto curso) sob a combinação atual. */
export type FrequenciasFiltrosCascataOptions = {
  classe: Set<string>
  disciplina: Set<string>
  periodo: Set<string>
  professor: Set<string>
  situacao: Set<string>
}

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
 * (ex.: classe, professor, disciplina), usando a mesma regra de reprovação.
 *
 * @returns Mapa chave → quantidade de disciplinas reprovadas por frequência naquele grupo.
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

/**
 * Verifica se um percentual de faltas acumulado está dentro da faixa escolhida
 * no filtro (valor = limite inferior da faixa; `'all'` desativa o filtro).
 */
export function estaNaFaixaFaltasFiltro(percentualFaltasTotal: number, valor: string): boolean {
  const faixa = getFaixaFaltasFiltro(valor)
  return faixa ? percentualEmFaixaFaltas(percentualFaltasTotal, faixa) : true
}

/** Classes distintas de um curso. */
export function getClassesPorCurso(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  cursoId: string,
): Set<string> {
  return getValoresDistintosPorCurso(frequencias, cursoId, 'classe')
}

/** Disciplinas (unidades curriculares) distintas de um curso. */
export function getDisciplinasPorCurso(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  cursoId: string,
): Set<string> {
  return getValoresDistintosPorCurso(frequencias, cursoId, 'unidadeCurricular')
}

/** Faixa de faltas correspondente ao valor do filtro (`'all'` ou inválido → `undefined`). */
export function getFaixaFaltasFiltro(valor: string): FaixaFaltas | undefined {
  return FAIXAS_FALTAS.find((faixa) => String(faixa.min) === valor)
}

/**
 * Campos da página de Frequências para o núcleo genérico de cascata. A ordem
 * define a precedência de descarte na sanitização: o curso é o filtro-mestre
 * (imutável) e os demais seguem período → disciplina → classe → professor →
 * situação. O período de entrada é resolvido via `getPeriodo(matriculaId)`, pois
 * não faz parte do contrato da frequência.
 */
export function getFrequenciasCascataCampos(
  getPeriodo: (matriculaId: string) => string | undefined,
): Array<FiltroCascataCampo<ApiFrequenciaDTO>> {
  return [
    { getValue: (f) => f.cursoId, key: 'curso' },
    { getValue: (f) => getPeriodo(f.matriculaId), key: 'periodo' },
    { getValue: (f) => f.unidadeCurricular, key: 'disciplina' },
    // `classe` é null-ável no contrato — null não entra nas opções de classe
    { getValue: (f) => f.classe, key: 'classe' },
    { getValue: (f) => f.professor, key: 'professor' },
    { getValue: (f) => f.situacaoUC, key: 'situacao' },
  ]
}

/**
 * Calcula as opções de cada filtro da página de Frequências em cascata: para
 * cada campo, retorna apenas os valores que coexistem com a combinação atual
 * dos DEMAIS filtros (o próprio campo é excluído da restrição, para que a
 * opção selecionada continue aparecendo e a validação "é válido?" funcione
 * comparando o valor selecionado com o próprio conjunto retornado).
 *
 * O curso atua como filtro-mestre: sempre aplicado e nunca restringido — suas
 * opções vêm da lista de cursos (ex.: `ApiCursoDTO`), não dos registros.
 */
export function getFrequenciasFiltrosCascata(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  getPeriodo: (matriculaId: string) => string | undefined,
  filtros: FrequenciasFiltrosCascataInput,
): FrequenciasFiltrosCascataOptions {
  const opcoes = getFiltrosCascataOptions(
    frequencias,
    getFrequenciasCascataCampos(getPeriodo),
    filtros,
  )
  return {
    classe: opcoes.classe,
    disciplina: opcoes.disciplina,
    periodo: opcoes.periodo,
    professor: opcoes.professor,
    situacao: opcoes.situacao,
  }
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

/**
 * Sanitiza os filtros em cascata da página de Frequências: delega ao núcleo
 * genérico, mantendo o curso como filtro-mestre (nunca sanitizado) e a
 * precedência de descarte definida pela ordem de `getFrequenciasCascataCampos`.
 *
 * A sanitização é ITERATIVA: a cada descarte, as opções são recalculadas com o
 * estado parcialmente relaxado, então uma seleção só é removida quando
 * realmente conflita com as que permanecem (ex.: ao trocar o curso, um filtro
 * que continua válido no novo curso é mantido). Idempotente.
 */
export function sanitizeFrequenciasFiltrosCascata(
  frequencias: ReadonlyArray<ApiFrequenciaDTO>,
  getPeriodo: (matriculaId: string) => string | undefined,
  filtros: FrequenciasFiltrosCascataInput,
): FrequenciasFiltrosCascataInput {
  const sanitizados = sanitizeFiltrosCascata(
    frequencias,
    getFrequenciasCascataCampos(getPeriodo),
    filtros,
    ['curso'],
  )
  return {
    classe: sanitizados.classe ?? 'all',
    curso: sanitizados.curso ?? 'all',
    disciplina: sanitizados.disciplina ?? 'all',
    periodo: sanitizados.periodo ?? 'all',
    professor: sanitizados.professor ?? 'all',
    situacao: sanitizados.situacao ?? 'all',
  }
}
