'use client'

import { CalendarDays } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'

interface EstagiosPorMesProps {
  estagios: Estagio[]
  /** Sobrepor os anos (eixo X = jan–dez, uma série por ano) */
  sobreporAnos?: boolean
}

const NOMES_MES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

const MESES_CURTOS = NOMES_MES.map((nome) => nome.slice(0, 3))

/** Cores das séries anuais (cicla quando há mais anos que cores). */
const CORES_ANOS = [
  '#3b82f6',
  '#f59e0b',
  '#10b981',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
]

/**
 * Linha temporal de estágios iniciados por MÊS de data de início.
 * Meses vazios entre o primeiro e o último registro são incluídos com valor 0,
 * para que a trajetória fique contínua mês a mês.
 *
 * Com `sobreporAnos`, o eixo X passa a ser o mês (jan–dez) e cada ano vira uma
 * série, permitindo comparar os mesmos meses entre anos diferentes.
 */
export function EstagiosPorMes({ estagios, sobreporAnos = false }: EstagiosPorMesProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const { anos, contagem } = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const estagio of estagios) {
      // "YYYY-MM" (7 primeiros caracteres de uma data ISO "YYYY-MM-DD")
      const mes = estagio.dataInicio?.slice(0, 7)
      if (!mes) continue
      mapa.set(mes, (mapa.get(mes) ?? 0) + 1)
    }
    const conjunto = new Set<string>()
    for (const chave of mapa.keys()) conjunto.add(chave.slice(0, 4))
    return { anos: [...conjunto].sort(), contagem: mapa }
  }, [estagios])

  const data = useMemo(() => {
    if (contagem.size === 0) return []

    const meses = [...contagem.keys()].sort()
    const [primeiroAno, primeiroMes] = meses[0].split('-').map(Number)
    const [ultimoAno, ultimoMes] = meses[meses.length - 1].split('-').map(Number)

    const resultado: Array<{ chave: string; rotulo: string; value: number }> = []
    let ano = primeiroAno
    let mes = primeiroMes
    while (ano < ultimoAno || (ano === ultimoAno && mes <= ultimoMes)) {
      const chave = `${ano}-${String(mes).padStart(2, '0')}`
      resultado.push({ chave, rotulo: rotuloCurto(chave), value: contagem.get(chave) ?? 0 })
      mes += 1
      if (mes > 12) {
        mes = 1
        ano += 1
      }
    }
    return resultado
  }, [contagem])

  /** 12 linhas (jan–dez) com uma coluna por ano. */
  const dataSobreposta = useMemo(
    () =>
      MESES_CURTOS.map((rotulo, indice) => {
        const linha: Record<string, number | string> = { mesIndex: indice, rotulo }
        for (const ano of anos) {
          linha[ano] = contagem.get(`${ano}-${String(indice + 1).padStart(2, '0')}`) ?? 0
        }
        return linha
      }),
    [anos, contagem],
  )

  if (!mounted) {
    return (
      <div aria-hidden className="h-45 w-full">
        <div className="flex h-full items-center justify-center">
          <div className="bg-muted h-40 w-full animate-pulse rounded-md" />
        </div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <EmptyState
        className="min-h-45"
        description="Nenhum estágio com data de início para exibir a evolução mensal."
        icon={CalendarDays}
        title="Nenhum dado disponível"
      />
    )
  }

  if (sobreporAnos) {
    return (
      <div className="w-full">
        <div className="h-45 w-full">
          <ResponsiveContainer height={180} width="100%">
            <AreaChart data={dataSobreposta} margin={{ bottom: 0, left: 0, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                axisLine={false}
                dataKey="rotulo"
                minTickGap={8}
                stroke="var(--muted-foreground)"
                tick={{ fontSize: 11 }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                stroke="var(--muted-foreground)"
                tick={{ fontSize: 11 }}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const indice = Number(payload[0].payload.mesIndex)
                  return (
                    <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                      <p className="mb-1 font-medium">{rotuloCompletoMes(indice)}</p>
                      {payload.map((item) => (
                        <p className="flex items-center gap-1.5" key={String(item.dataKey)}>
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: String(item.color) }}
                          />
                          <span className="text-muted-foreground">{String(item.dataKey)}:</span>
                          <span className="font-medium tabular-nums">
                            {formatarValor(item.value)}
                          </span>
                        </p>
                      ))}
                    </div>
                  )
                }}
              />
              {anos.map((ano, indice) => {
                const cor = CORES_ANOS[indice % CORES_ANOS.length]
                return (
                  <Area
                    activeDot={{ r: 3 }}
                    dataKey={ano}
                    dot={false}
                    fill={cor}
                    fillOpacity={0.08}
                    key={ano}
                    stroke={cor}
                    strokeWidth={2}
                    type="monotone"
                  />
                )
              })}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {anos.map((ano, indice) => (
            <div className="flex items-center gap-1.5" key={ano}>
              <div
                className="size-2.5 rounded-full"
                style={{ backgroundColor: CORES_ANOS[indice % CORES_ANOS.length] }}
              />
              <span className="text-muted-foreground text-xs">{ano}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="h-45 w-full">
      <ResponsiveContainer height={180} width="100%">
        <AreaChart data={data} margin={{ bottom: 0, left: 0, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="estagiosMesFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="rotulo"
            minTickGap={16}
            stroke="var(--muted-foreground)"
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            stroke="var(--muted-foreground)"
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const item = payload[0]
              return (
                <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{rotuloCompleto(item.payload.chave)}</p>
                  <p className="text-muted-foreground">{item.value} estágio(s) iniciado(s)</p>
                </div>
              )
            }}
          />
          <Area
            dataKey="value"
            fill="url(#estagiosMesFill)"
            stroke="var(--chart-2)"
            strokeWidth={2}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Valor numérico do tooltip (o tipo do Recharts também aceita funções). */
function formatarValor(value: unknown): number | string {
  return typeof value === 'number' || typeof value === 'string' ? value : '—'
}

/** Rótulo completo para o tooltip, ex.: "Outubro de 2025". */
function rotuloCompleto(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  const nome = NOMES_MES[mes - 1] ?? ''
  return nome ? `${nome[0].toUpperCase()}${nome.slice(1)} de ${ano}` : chave
}

/** Rótulo completo do mês a partir do índice (0–11), ex.: "Outubro". */
function rotuloCompletoMes(indice: number): string {
  const nome = NOMES_MES[indice] ?? ''
  return nome ? `${nome[0].toUpperCase()}${nome.slice(1)}` : ''
}

/** Rótulo curto do eixo X, ex.: "out/25". */
function rotuloCurto(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  return `${NOMES_MES[mes - 1]?.slice(0, 3)}/${String(ano % 100)}`
}
