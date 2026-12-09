import { describe, expect, it } from 'vitest'

import type { ApiEstagioDTO } from '@/types/api'

import {
  contarPorPrazo,
  diasAtrasoEstagio,
  getPrazoEstagio,
  hojeISO,
  PRAZO_FILTER_OPTIONS,
  PRAZO_LABELS,
  PRAZO_ORDEM,
} from '@/lib/estagios'

const HOJE = '2026-12-08'

function estagio(overrides: Partial<ApiEstagioDTO> = {}): ApiEstagioDTO {
  return {
    cargaHoraria: null,
    codigoExterno: 1,
    convenio: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    cursoCodigo: null,
    cursoNome: null,
    dataFechamento: null,
    dataInicio: '2026-01-01',
    dataPrevisaoEncerramento: '2026-12-31',
    estudanteNome: 'Estudante',
    id: 'estagio-1',
    orientador: null,
    planoAtividades: null,
    situacao: 'Iniciado',
    tipo: 'Obrigatório',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('getPrazoEstagio', () => {
  it('classifica como finalizado todo estágio com data de fechamento', () => {
    expect(getPrazoEstagio(estagio({ dataFechamento: '2026-11-01' }), HOJE)).toBe('finalizado')

    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-11-01', dataPrevisaoEncerramento: '2026-12-01' }),
        HOJE,
      ),
    ).toBe('finalizado')

    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-12-05', dataPrevisaoEncerramento: '2026-12-01' }),
        HOJE,
      ),
    ).toBe('finalizado')
  })

  it('considera finalizado mesmo sem previsão de encerramento', () => {
    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-11-01', dataPrevisaoEncerramento: null }),
        HOJE,
      ),
    ).toBe('finalizado')
  })

  it('dá prioridade a finalizado sobre futuro (fechamento com início futuro)', () => {
    expect(
      getPrazoEstagio(estagio({ dataFechamento: '2026-12-01', dataInicio: '2026-12-09' }), HOJE),
    ).toBe('finalizado')
  })

  it('classifica como futuro quando o início é depois de hoje e não há fechamento', () => {
    expect(getPrazoEstagio(estagio({ dataInicio: '2026-12-09' }), HOJE)).toBe('futuro')
    expect(
      getPrazoEstagio(estagio({ dataInicio: '2026-12-09', dataPrevisaoEncerramento: null }), HOJE),
    ).toBe('futuro')
  })

  it('classifica como atrasado quando a previsão venceu sem fechamento', () => {
    expect(getPrazoEstagio(estagio({ dataPrevisaoEncerramento: '2026-12-07' }), HOJE)).toBe(
      'atrasado',
    )
  })

  it('considera no prazo quando a previsão vence hoje', () => {
    expect(getPrazoEstagio(estagio({ dataPrevisaoEncerramento: HOJE }), HOJE)).toBe('no_prazo')
  })

  it('classifica como sem previsão o estágio em andamento sem previsão', () => {
    expect(getPrazoEstagio(estagio({ dataPrevisaoEncerramento: null }), HOJE)).toBe('sem_previsao')
  })
})

describe('diasAtrasoEstagio', () => {
  it('conta os dias entre a previsão vencida e hoje', () => {
    expect(diasAtrasoEstagio(estagio({ dataPrevisaoEncerramento: '2026-12-01' }), HOJE)).toBe(7)
  })

  it('é nulo quando o estágio não está atrasado', () => {
    expect(diasAtrasoEstagio(estagio(), HOJE)).toBeNull()
    expect(
      diasAtrasoEstagio(
        estagio({ dataFechamento: '2026-12-10', dataPrevisaoEncerramento: '2026-12-01' }),
        HOJE,
      ),
    ).toBeNull()
  })
})

describe('contarPorPrazo', () => {
  it('conta cada categoria e zera as ausentes', () => {
    const contagem = contarPorPrazo(
      [
        estagio(), // no prazo (previsão padrão vigente)
        estagio({ dataPrevisaoEncerramento: '2026-12-07' }), // atrasado
        estagio({ dataPrevisaoEncerramento: null }), // sem previsão
        estagio({ dataInicio: '2027-01-01' }), // futuro
        estagio({ dataFechamento: '2026-11-01' }), // finalizado
        estagio({ dataFechamento: '2026-12-05', dataPrevisaoEncerramento: '2026-12-01' }), // finalizado
      ],
      HOJE,
    )

    expect(contagem).toEqual({
      atrasado: 1,
      finalizado: 2,
      futuro: 1,
      no_prazo: 1,
      sem_previsao: 1,
    })
  })

  it('soma exatamente o total de estágios', () => {
    const estagios = [
      estagio({ dataPrevisaoEncerramento: '2026-12-07' }),
      estagio(),
      estagio({ dataInicio: '2027-01-05', dataPrevisaoEncerramento: null }),
      estagio({ dataPrevisaoEncerramento: null }),
      estagio({ dataFechamento: '2026-12-10', dataPrevisaoEncerramento: null }),
    ]

    const contagem = contarPorPrazo(estagios, HOJE)

    expect(contagem).toMatchObject({
      atrasado: 1,
      finalizado: 1,
      futuro: 1,
      no_prazo: 1,
      sem_previsao: 1,
    })
    expect(Object.values(contagem).reduce((acc, v) => acc + v, 0)).toBe(estagios.length)
  })
})

describe('catálogo de prazos', () => {
  it('tem rótulo para todas as categorias da ordem de exibição', () => {
    expect(PRAZO_ORDEM).toHaveLength(5)
    for (const prazo of PRAZO_ORDEM) {
      expect(PRAZO_LABELS[prazo]).toBeTruthy()
    }
  })

  it('expõe uma opção por categoria, sem duplicatas ("todos" vem da FilterBar)', () => {
    expect(PRAZO_FILTER_OPTIONS).toHaveLength(PRAZO_ORDEM.length)

    const valores = PRAZO_FILTER_OPTIONS.map((option) => option.value)
    expect(new Set(valores).size).toBe(valores.length)
  })
})

describe('hojeISO', () => {
  it('usa a data local, sem antecipar o dia à noite', () => {
    expect(hojeISO(new Date(2026, 11, 8, 23, 30))).toBe('2026-12-08')
  })

  it('preenche mês e dia com zero à esquerda', () => {
    expect(hojeISO(new Date(2027, 0, 5, 12, 0))).toBe('2027-01-05')
  })
})
