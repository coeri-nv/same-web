import { describe, expect, it } from 'vitest'

import {
  type FiltroCascataCampo,
  getFiltrosCascataOptions,
  sanitizeFiltrosCascata,
} from '../cascata'

interface Vinculo {
  atividadeComplementar: boolean
  curso: string
  integralizacao: number
  periodo: string
  situacao: string
}

const vinculos: Vinculo[] = [
  {
    atividadeComplementar: true,
    curso: 'Engenharia',
    integralizacao: 72,
    periodo: '2024.1',
    situacao: 'Em curso',
  },
  {
    atividadeComplementar: false,
    curso: 'Engenharia',
    integralizacao: 40,
    periodo: '2023.2',
    situacao: 'Trancado',
  },
  {
    atividadeComplementar: true,
    curso: 'Direito',
    integralizacao: 88,
    periodo: '2024.1',
    situacao: 'Em curso',
  },
  {
    atividadeComplementar: false,
    curso: 'Direito',
    integralizacao: 65,
    periodo: '2022.1',
    situacao: 'Integralizado',
  },
]

const campos: Array<FiltroCascataCampo<Vinculo>> = [
  { getValue: (v) => v.curso, key: 'curso' },
  { getValue: (v) => v.periodo, key: 'periodo' },
  { getValue: (v) => v.situacao, key: 'situacao' },
  {
    getValue: () => null,
    key: 'integralizacao',
    matches: (v, selecionado) => v.integralizacao >= Number(selecionado),
  },
]

const all = {
  atividade: 'all',
  curso: 'all',
  integralizacao: 'all',
  periodo: 'all',
  situacao: 'all',
}

// ---------------------------------------------------------------------------
// getFiltrosCascataOptions()
// ---------------------------------------------------------------------------
describe('getFiltrosCascataOptions', () => {
  it('should return all distinct values when no filter is active', () => {
    const opcoes = getFiltrosCascataOptions(vinculos, campos, all)

    expect([...opcoes.curso].sort()).toEqual(['Direito', 'Engenharia'])
    expect([...opcoes.periodo].sort()).toEqual(['2022.1', '2023.2', '2024.1'])
    expect([...opcoes.situacao].sort()).toEqual(['Em curso', 'Integralizado', 'Trancado'])
    // Campo com getValue null e matches customizado não gera opções
    expect(opcoes.integralizacao.size).toBe(0)
  })

  it('should constrain options of other fields by the selected field', () => {
    const opcoes = getFiltrosCascataOptions(vinculos, campos, { ...all, curso: 'Engenharia' })

    expect([...opcoes.periodo].sort()).toEqual(['2023.2', '2024.1'])
    expect([...opcoes.situacao].sort()).toEqual(['Em curso', 'Trancado'])
  })

  it('should apply custom matchers (threshold) when constraining other fields', () => {
    const opcoes = getFiltrosCascataOptions(vinculos, campos, { ...all, integralizacao: '70' })

    // Só os vínculos com integralização >= 70% contam (Engenharia 72 e Direito 88)
    expect([...opcoes.curso].sort()).toEqual(['Direito', 'Engenharia'])
    expect([...opcoes.periodo]).toEqual(['2024.1'])
  })

  it('should keep the selected value in its own option set (exclude-self)', () => {
    const opcoes = getFiltrosCascataOptions(vinculos, campos, { ...all, curso: 'Engenharia' })

    expect(opcoes.curso.has('Engenharia')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// sanitizeFiltrosCascata()
// ---------------------------------------------------------------------------
describe('sanitizeFiltrosCascata', () => {
  it('should keep all selections when the combination is valid (no-op)', () => {
    const filtros = {
      ...all,
      curso: 'Engenharia',
      periodo: '2024.1',
      situacao: 'Em curso',
    }
    expect(sanitizeFiltrosCascata(vinculos, campos, filtros)).toEqual(filtros)
  })

  it('should keep selections that remain valid after a change (no over-reset)', () => {
    // '2024.1' e 'Trancado' são ambos válidos em Engenharia, mas não coexistem:
    // apenas o período (primeiro na ordem de descarte) deve cair, preservando a
    // situação — em vez de descartar os dois (sobre-reset).
    const resultado = sanitizeFiltrosCascata(vinculos, campos, {
      ...all,
      curso: 'Engenharia',
      periodo: '2024.1',
      situacao: 'Trancado',
    })

    expect(resultado.periodo).toBe('all')
    expect(resultado.situacao).toBe('Trancado')
  })

  it('should not sanitize immutable (master) fields', () => {
    const resultado = sanitizeFiltrosCascata(
      vinculos,
      campos,
      { ...all, curso: 'Medicina', situacao: 'Em curso' },
      ['curso'],
    )

    // Curso é imutável: valor inexistente permanece como mestre — mas ainda
    // restringe os demais, então sem registros de Medicina a situação é descartada.
    expect(resultado.curso).toBe('Medicina')
    expect(resultado.situacao).toBe('all')
  })

  it('should resolve mutually incompatible selections keeping a consistent subset', () => {
    // 'Integralizado' só existe em Direito/2022.1; com curso Engenharia (mestre)
    // selecionado, a situação deve cair mas o curso permanece.
    const resultado = sanitizeFiltrosCascata(
      vinculos,
      campos,
      { ...all, curso: 'Engenharia', situacao: 'Integralizado' },
      ['curso'],
    )

    expect(resultado.curso).toBe('Engenharia')
    expect(resultado.situacao).toBe('all')
  })

  it('should reset everything when there are no records', () => {
    const resultado = sanitizeFiltrosCascata([], campos, {
      ...all,
      curso: 'X',
      situacao: 'Em curso',
    })
    expect(resultado).toEqual(all)
  })
})
