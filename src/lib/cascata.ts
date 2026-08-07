/**
 * Núcleo genérico dos filtros em cascata do sistema.
 *
 * O conceito (usado primeiro na página de Frequências) é: as opções de cada
 * filtro mostram apenas os valores que coexistem com a combinação atual dos
 * demais filtros, e valores selecionados que deixaram de ser compatíveis são
 * descartados automaticamente (sanitização iterativa, preservando o máximo de
 * seleções possível). Este módulo generaliza essa lógica para qualquer entidade
 * (frequências, matrículas, cursos etc.) através de campos configuráveis.
 */

/** Configuração de um campo de filtro para o cruzamento em cascata. */
export interface FiltroCascataCampo<T> {
  /**
   * Extrai o valor do campo no registro. `null`/`undefined` indica que o
   * registro não possui esse valor (é ignorado nas opções e nunca corresponde a
   * um valor selecionado).
   */
  getValue: (registro: T) => null | string | undefined
  /** Chave única do filtro (ex.: 'curso', 'situacao', 'periodo'). */
  key: string
  /**
   * Predicado customizado de correspondência para o campo (ex.: filtro por
   * limite de integralização, onde o registro corresponde quando
   * `percentual >= valorSelecionado`). Padrão: igualdade com `getValue`.
   */
  matches?: (registro: T, valorSelecionado: string) => boolean
}

/** Valores atuais dos filtros (chave → valor; `'all'` = sem filtro). */
export type FiltrosCascataValores = Record<string, string>

/**
 * Calcula as opções de cada campo em cascata: para cada campo, retorna apenas
 * os valores que coexistem com a combinação atual dos DEMAIS filtros (o próprio
 * campo é excluído da restrição, para que a opção selecionada continue
 * aparecendo e a validação "é válido?" funcione comparando o valor selecionado
 * com o próprio conjunto retornado).
 */
export function getFiltrosCascataOptions<T>(
  registros: ReadonlyArray<T>,
  campos: ReadonlyArray<FiltroCascataCampo<T>>,
  filtros: FiltrosCascataValores,
): Record<string, Set<string>> {
  const opcoes: Record<string, Set<string>> = {}
  for (const campo of campos) opcoes[campo.key] = new Set<string>()

  for (const registro of registros) {
    for (const campo of campos) {
      if (!registroConfere(registro, campos, filtros, campo.key)) continue
      const valor = campo.getValue(registro)
      if (valor != null) opcoes[campo.key].add(valor)
    }
  }

  return opcoes
}

/**
 * Sanitiza os filtros em cascata: retorna uma cópia com os valores que não
 * coexistem com a combinação sobrevivente descartados (voltando para `'all'`).
 *
 * A sanitização é ITERATIVA (diferente de um passe único): a cada descarte, as
 * opções são recalculadas com o estado parcialmente relaxado, então uma seleção
 * só é removida quando realmente conflita com as que permanecem — ex.: ao
 * trocar o curso, um filtro que continua válido no novo curso é mantido.
 *
 * Idempotente e limitado: no máximo um descarte por rodada, e cada campo é
 * descartado no máximo uma vez. Quando várias seleções conflitam entre si, a
 * precedência de quem é descartado segue a ordem de `campos` (campos imutáveis
 * primeiro, ignorados).
 *
 * @param camposImutaveis Chaves que nunca são sanitizadas (filtros-mestre,
 *   ex.: curso), embora continuem restringindo as opções dos demais campos.
 */
export function sanitizeFiltrosCascata<T>(
  registros: ReadonlyArray<T>,
  campos: ReadonlyArray<FiltroCascataCampo<T>>,
  filtros: FiltrosCascataValores,
  camposImutaveis: ReadonlyArray<string> = [],
): FiltrosCascataValores {
  const resultado: FiltrosCascataValores = { ...filtros }
  const sanitizaveis = campos
    .map((campo) => campo.key)
    .filter((key) => !camposImutaveis.includes(key))

  let mudou = true
  while (mudou) {
    mudou = false
    const opcoes = getFiltrosCascataOptions(registros, campos, resultado)
    for (const key of sanitizaveis) {
      const valor = resultado[key] ?? 'all'
      if (valor !== 'all' && !opcoes[key].has(valor)) {
        resultado[key] = 'all'
        mudou = true
        break
      }
    }
  }

  return resultado
}

function registroConfere<T>(
  registro: T,
  campos: ReadonlyArray<FiltroCascataCampo<T>>,
  filtros: FiltrosCascataValores,
  excluido: null | string,
): boolean {
  for (const campo of campos) {
    if (campo.key === excluido) continue
    const valor = filtros[campo.key] ?? 'all'
    if (valor === 'all') continue
    if (campo.matches) {
      if (!campo.matches(registro, valor)) return false
    } else if (campo.getValue(registro) !== valor) {
      return false
    }
  }
  return true
}
