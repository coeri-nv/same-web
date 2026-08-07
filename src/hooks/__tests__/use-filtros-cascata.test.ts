import { act, renderHook, waitFor } from '@testing-library/react'
import { useMemo, useState } from 'react'
import { describe, expect, it } from 'vitest'

import type { FiltroCascataCampo } from '@/lib/cascata'

import { useFiltrosCascata } from '../use-filtros-cascata'

interface Vinculo {
  curso: string
  periodo: string
  situacao: string
}

const registros: Vinculo[] = [
  { curso: 'Engenharia', periodo: '2024.1', situacao: 'Em curso' },
  { curso: 'Engenharia', periodo: '2023.2', situacao: 'Trancado' },
  { curso: 'Direito', periodo: '2024.1', situacao: 'Em curso' },
]

const campos: Array<FiltroCascataCampo<Vinculo>> = [
  { getValue: (v) => v.curso, key: 'curso' },
  { getValue: (v) => v.periodo, key: 'periodo' },
  { getValue: (v) => v.situacao, key: 'situacao' },
]

const IMUTAVEIS = ['curso']

function useHarness(initial: Record<string, string>) {
  const [filtros, setFiltros] = useState(initial)
  const setters = useMemo(
    () => ({
      curso: (v: string) => setFiltros((f) => ({ ...f, curso: v })),
      periodo: (v: string) => setFiltros((f) => ({ ...f, periodo: v })),
      situacao: (v: string) => setFiltros((f) => ({ ...f, situacao: v })),
    }),
    [],
  )

  const opcoes = useFiltrosCascata({
    campos,
    camposImutaveis: IMUTAVEIS,
    filtros,
    ordenacao: { periodo: 'desc' },
    registros,
    setters,
  })

  return { filtros, opcoes, setters }
}

function values(opcoes: Record<string, { value: string }[]>, key: string): string[] {
  return opcoes[key].map((o) => o.value)
}

describe('useFiltrosCascata', () => {
  it('should constrain options by the selected filters', () => {
    const { result } = renderHook(() =>
      useHarness({ curso: 'all', periodo: 'all', situacao: 'all' }),
    )

    expect(values(result.current.opcoes, 'curso')).toEqual(['Direito', 'Engenharia'])
    expect(values(result.current.opcoes, 'periodo')).toEqual(['2024.1', '2023.2'])
    expect(values(result.current.opcoes, 'situacao')).toEqual(['Em curso', 'Trancado'])

    act(() => result.current.setters.curso('Direito'))

    expect(values(result.current.opcoes, 'periodo')).toEqual(['2024.1'])
    expect(values(result.current.opcoes, 'situacao')).toEqual(['Em curso'])
  })

  it('should sanitize conflicting values on mount (deep link)', async () => {
    const { result } = renderHook(() =>
      useHarness({ curso: 'Engenharia', periodo: '2023.2', situacao: 'Em curso' }),
    )

    // 2023.2 em Engenharia é 'Trancado' — o período conflita e é descartado,
    // mas a situação (válida em Engenharia) permanece.
    await waitFor(() => {
      expect(result.current.filtros.periodo).toBe('all')
    })
    expect(result.current.filtros.situacao).toBe('Em curso')
    expect(result.current.filtros.curso).toBe('Engenharia')
  })

  it('should drop only the conflicting selection when both are valid in the course (no over-reset)', async () => {
    const { result } = renderHook(() =>
      useHarness({ curso: 'Engenharia', periodo: '2024.1', situacao: 'Trancado' }),
    )

    // '2024.1' e 'Trancado' são ambos válidos em Engenharia, mas não coexistem:
    // apenas o período (primeiro na ordem) deve cair; a situação permanece.
    await waitFor(() => {
      expect(result.current.filtros.periodo).toBe('all')
    })
    expect(result.current.filtros.situacao).toBe('Trancado')
  })

  it('should keep valid selections unchanged (no resets)', () => {
    const { result } = renderHook(() =>
      useHarness({ curso: 'Engenharia', periodo: '2024.1', situacao: 'Em curso' }),
    )

    expect(result.current.filtros).toEqual({
      curso: 'Engenharia',
      periodo: '2024.1',
      situacao: 'Em curso',
    })
  })
})
