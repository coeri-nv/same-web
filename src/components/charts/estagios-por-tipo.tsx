'use client'

import { GraduationCap } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'

const DEFAULT_TIPO_COLOR = '#6b7280'

const TIPO_COLORS: Record<string, string> = {
  'Não Obrigatório': '#8b5cf6',
  Obrigatório: '#3b82f6',
}

/**
 * Cores dos tipos que chegam do relatório como texto livre (equiparações e
 * convalidações). A comparação é por trecho para cobrir variações vindas do
 * relatório, como "Convalidação de Estágio" ou "Equiparação/Convalidação".
 */
const TIPO_COLORS_ESPECIAIS: Array<{ cor: string; trecho: string }> = [
  { cor: '#f59e0b', trecho: 'Equiparação' },
  { cor: '#10b981', trecho: 'Convalidação' },
]

interface EstagiosPorTipoProps {
  estagios: Estagio[]
}

/** Barras do tipo de estágio: Obrigatório, Não Obrigatório, Equiparação e Convalidação. */
export function EstagiosPorTipo({ estagios }: EstagiosPorTipoProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const estagio of estagios) {
      counts[estagio.tipo] = (counts[estagio.tipo] || 0) + 1
    }
    return Object.entries(counts).map(([name, value]) => ({
      color: corDoTipo(name),
      name,
      value,
    }))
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
        description="Nenhum estágio encontrado para exibir a distribuição por tipo."
        icon={GraduationCap}
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="h-45 w-full">
      <ResponsiveContainer height={180} width="100%">
        <BarChart data={data} margin={{ bottom: 0, left: 0, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="name"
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
                  <p className="font-medium">{item.payload.name}</p>
                  <p className="text-muted-foreground">{item.value} estágio(s)</p>
                </div>
              )
            }}
          />
          <Bar dataKey="value" maxBarSize={48} radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell fill={entry.color} key={`cell-${index}`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Cor da barra de um tipo de estágio. */
function corDoTipo(tipo: string): string {
  const cor = TIPO_COLORS[tipo]
  if (cor) return cor

  const normalizado = tipo.trim().toLowerCase()
  const especial = TIPO_COLORS_ESPECIAIS.find(({ trecho }) =>
    normalizado.includes(trecho.toLowerCase()),
  )
  return especial?.cor ?? DEFAULT_TIPO_COLOR
}
