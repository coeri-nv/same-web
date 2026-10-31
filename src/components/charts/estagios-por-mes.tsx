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

/**
 * Linha temporal de estágios iniciados por MÊS de data de início.
 * Meses vazios entre o primeiro e o último registro são incluídos com valor 0,
 * para que a trajetória fique contínua mês a mês.
 */
export function EstagiosPorMes({ estagios }: EstagiosPorMesProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const counts = new Map<string, number>()
    for (const estagio of estagios) {
      // "YYYY-MM" (7 primeiros caracteres de uma data ISO "YYYY-MM-DD")
      const mes = estagio.dataInicio?.slice(0, 7)
      if (!mes) continue
      counts.set(mes, (counts.get(mes) ?? 0) + 1)
    }
    if (counts.size === 0) return []

    const meses = [...counts.keys()].sort()
    const [primeiroAno, primeiroMes] = meses[0].split('-').map(Number)
    const [ultimoAno, ultimoMes] = meses[meses.length - 1].split('-').map(Number)

    const resultado: Array<{ chave: string; rotulo: string; value: number }> = []
    let ano = primeiroAno
    let mes = primeiroMes
    while (ano < ultimoAno || (ano === ultimoAno && mes <= ultimoMes)) {
      const chave = `${ano}-${String(mes).padStart(2, '0')}`
      resultado.push({ chave, rotulo: rotuloCurto(chave), value: counts.get(chave) ?? 0 })
      mes += 1
      if (mes > 12) {
        mes = 1
        ano += 1
      }
    }
    return resultado
  }, [estagios])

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

/** Rótulo completo para o tooltip, ex.: "Outubro de 2025". */
function rotuloCompleto(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  const nome = NOMES_MES[mes - 1] ?? ''
  return nome ? `${nome[0].toUpperCase()}${nome.slice(1)} de ${ano}` : chave
}

/** Rótulo curto do eixo X, ex.: "out/25". */
function rotuloCurto(chave: string): string {
  const [ano, mes] = chave.split('-').map(Number)
  return `${NOMES_MES[mes - 1]?.slice(0, 3)}/${String(ano % 100)}`
}
