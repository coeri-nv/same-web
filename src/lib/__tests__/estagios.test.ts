import { describe, expect, it } from 'vitest'

import type { ApiEstagioDTO } from '@/types/api'

import {
  contarPorPrazo,
  getPrazoEstagio,
  hojeISO,
  PRAZO_FILTER_OPTIONS,
  PRAZO_LABELS,
  PRAZO_ORDEM,
  resumirPrazosExibicao,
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
  it('classifica como futuro quando o início é depois de hoje', () => {
    expect(getPrazoEstagio(estagio({ dataInicio: '2026-12-09' }), HOJE)).toBe('futuro')
  })

  it('mantém futuro mesmo com data de fechamento', () => {
    expect(
      getPrazoEstagio(estagio({ dataFechamento: '2026-12-01', dataInicio: '2026-12-09' }), HOJE),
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

  it('classifica como finalizado no prazo quando fecha até a previsão', () => {
    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-11-01', dataPrevisaoEncerramento: '2026-12-01' }),
        HOJE,
      ),
    ).toBe('finalizado_no_prazo')

    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-12-01', dataPrevisaoEncerramento: '2026-12-01' }),
        HOJE,
      ),
    ).toBe('finalizado_no_prazo')
  })

  it('classifica como finalizado com atraso quando fecha depois da previsão', () => {
    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-12-05', dataPrevisaoEncerramento: '2026-12-01' }),
        HOJE,
      ),
    ).toBe('finalizado_com_atraso')
  })

  it('classifica como sem previsão o estágio finalizado sem previsão', () => {
    expect(
      getPrazoEstagio(
        estagio({ dataFechamento: '2026-11-01', dataPrevisaoEncerramento: null }),
        HOJE,
      ),
    ).toBe('sem_previsao')
  })
})

describe('contarPorPrazo', () => {
  it('conta cada categoria e zera as ausentes', () => {
    const contagem = contarPorPrazo(
      [
        estagio(),
        estagio({ dataPrevisaoEncerramento: '2026-12-07' }),
        estagio({ dataPrevisaoEncerramento: null }),
        estagio({ dataInicio: '2027-01-01' }),
        estagio({ dataFechamento: '2026-12-05', dataPrevisaoEncerramento: '2026-12-01' }),
        estagio({ dataFechamento: '2026-11-01', dataPrevisaoEncerramento: '2026-12-01' }),
      ],
      HOJE,
    )

    expect(contagem).toEqual({
      atrasado: 1,
      finalizado_com_atraso: 1,
      finalizado_no_prazo: 1,
      futuro: 1,
      no_prazo: 1,
      sem_previsao: 1,
    })
  })
})

describe('resumirPrazosExibicao', () => {
  it('conta fechado sem previsão como finalizado, não como sem previsão', () => {
    const resumo = resumirPrazosExibicao(
      [estagio({ dataFechamento: '2026-11-01', dataPrevisaoEncerramento: null })],
      HOJE,
    )

    expect(resumo.finalizados).toBe(1)
    expect(resumo.semPrevisao).toBe(0)
    expect(resumo.fechadosComAtraso).toBe(0)
  })

  it('conta fechado com início futuro como futuro (início futuro vence fechamento)', () => {
    const resumo = resumirPrazosExibicao(
      [estagio({ dataFechamento: '2026-12-01', dataInicio: '2026-12-09' })],
      HOJE,
    )

    expect(resumo.futuros).toBe(1)
    expect(resumo.finalizados).toBe(0)
    expect(resumo.fechadosComAtraso).toBe(0)
  })

  it('mede o atraso pela comparação de datas, sem depender do status', () => {
    const noPrazo = resumirPrazosExibicao(
      [estagio({ dataFechamento: '2026-12-01', dataPrevisaoEncerramento: '2026-12-01' })],
      HOJE,
    )
    const comAtraso = resumirPrazosExibicao(
      [estagio({ dataFechamento: '2026-12-02', dataPrevisaoEncerramento: '2026-12-01' })],
      HOJE,
    )

    expect(noPrazo.fechadosComAtraso).toBe(0)
    expect(comAtraso.fechadosComAtraso).toBe(1)
  })

  it('separa as categorias em andamento e soma exatamente o total', () => {
    const resumo = resumirPrazosExibicao(
      [
        estagio({ dataPrevisaoEncerramento: '2026-12-07' }), // atrasado
        estagio(), // no prazo (previsão padrão vigente)
        estagio({ dataInicio: '2027-01-05', dataPrevisaoEncerramento: null }), // futuro
        estagio({ dataPrevisaoEncerramento: null }), // em andamento sem previsão
        estagio({ dataFechamento: '2026-12-10', dataPrevisaoEncerramento: '2026-12-01' }), // atraso
      ],
      HOJE,
    )

    expect(resumo).toMatchObject({
      atrasados: 1,
      fechadosComAtraso: 1,
      finalizados: 1,
      futuros: 1,
      noPrazo: 1,
      semPrevisao: 1,
      total: 5,
    })
    expect(
      resumo.atrasados + resumo.finalizados + resumo.futuros + resumo.noPrazo + resumo.semPrevisao,
    ).toBe(resumo.total)
  })
})

describe('catálogo de prazos', () => {
  it('tem rótulo para todas as categorias da ordem de exibição', () => {
    expect(PRAZO_ORDEM).toHaveLength(6)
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
