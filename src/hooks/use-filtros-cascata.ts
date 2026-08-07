'use client'

import { useEffect, useMemo } from 'react'

import type { FiltroCascataCampo } from '@/lib/cascata'

import { getFiltrosCascataOptions, sanitizeFiltrosCascata } from '@/lib/cascata'

export interface FilterOption {
  label: string
  value: string
}

/**
 * Ordenação padrão dos campos de período nas páginas: do mais recente para o
 * mais antigo (ex.: 2024.1 antes de 2023.2). Use como `ordenacao` no hook.
 */
export const ORDENACAO_PERIODO_DESC = { periodo: 'desc' } as const

interface UseFiltrosCascataOptions<T> {
  /** Configuração dos campos que participam da cascata. */
  campos: ReadonlyArray<FiltroCascataCampo<T>>
  /** Chaves que nunca são sanitizadas (filtros-mestre, ex.: curso). */
  camposImutaveis?: ReadonlyArray<string>
  /** Valores atuais de cada filtro (chave → valor; `'all'` = sem filtro). */
  filtros: Record<string, string>
  /** Ordenação das opções por campo (`'asc'` pt-BR é o padrão; período costuma usar `'desc'`). */
  ordenacao?: Partial<Record<string, 'asc' | 'desc'>>
  /** Registros-base para o cruzamento (ex.: vínculos sem filtros aplicados). */
  registros: ReadonlyArray<T>
  /** Setters por chave — campos sem setter não participam da sanitização. */
  setters: Record<string, ((value: string) => void) | undefined>
}

/**
 * Hook genérico dos filtros em cascata: calcula as opções de cada campo
 * considerando a combinação atual de TODOS os demais filtros (curso-mestre e
 * campos configuráveis) e sanitiza automaticamente os valores selecionados que
 * deixaram de ser compatíveis — inclusive deep links (URL) com valores
 * inexistentes. Idempotente: após a correção, os valores restantes são todos
 * válidos e nada mais é resetado.
 *
 * IMPORTANTE: passe `filtros`, `setters` e `campos` memoizados (useMemo) no
 * chamador para que o memo/efeito só recalculem quando algo realmente mudar.
 */
export function useFiltrosCascata<T>({
  campos,
  camposImutaveis = [],
  filtros,
  ordenacao = {},
  registros,
  setters,
}: UseFiltrosCascataOptions<T>): Record<string, FilterOption[]> {
  const opcoes = useMemo(
    () => getFiltrosCascataOptions(registros, campos, filtros),
    [campos, filtros, registros],
  )

  // Sanitização em cascata (iterativa — ver JSDoc de `sanitizeFiltrosCascata`)
  useEffect(() => {
    const sanitizados = sanitizeFiltrosCascata(registros, campos, filtros, camposImutaveis)
    for (const [key, valor] of Object.entries(sanitizados)) {
      const setter = setters[key]
      if (setter && valor !== filtros[key]) setter(valor)
    }
  }, [campos, camposImutaveis, filtros, registros, setters])

  return useMemo(
    () =>
      Object.fromEntries(
        Object.entries(opcoes).map(([key, valores]) => [
          key,
          toOptions(valores, ordenacao[key] ?? 'asc'),
        ]),
      ) as Record<string, FilterOption[]>,
    [opcoes, ordenacao],
  )
}

function toOptions(valores: Set<string>, ordem: 'asc' | 'desc'): FilterOption[] {
  const sorted = [...valores].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const lista = ordem === 'desc' ? sorted.reverse() : sorted
  return lista.map((value) => ({ label: value, value }))
}
