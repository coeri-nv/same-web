'use client'

import { Activity } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'

const SITUACAO_COLORS: Record<string, string> = {
  Finalizado: '#84cc16',
  Iniciado: '#3b82f6',
  Rescindido: '#ef4444',
  Suspenso: '#f59e0b',
}

const FALLBACK_COLOR = '#6b7280'

interface EstagiosPorSituacaoProps {
  estagios: Estagio[]
}

/** Donut da situação dos estágios (Iniciado, Finalizado, Suspenso, Rescindido). */
export function EstagiosPorSituacao({ estagios }: EstagiosPorSituacaoProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const estagio of estagios) {
      counts[estagio.situacao] = (counts[estagio.situacao] || 0) + 1
    }
    return Object.entries(counts)
      .map(([name, value]) => ({
        color: SITUACAO_COLORS[name] ?? FALLBACK_COLOR,
        name,
        value,
      }))
      .sort((a, b) => b.value - a.value)
  }, [estagios])

  if (!mounted) {
    return (
      <div aria-hidden className="h-45 w-full">
        <div className="flex h-full items-center justify-center">
          <div className="bg-muted h-32 w-32 animate-pulse rounded-full" />
        </div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <EmptyState
        className="min-h-45"
        description="Nenhum estágio encontrado para exibir a distribuição por situação."
        icon={Activity}
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="h-45 w-full">
      <ResponsiveContainer height={180} width="100%">
        <PieChart>
          <Pie
            cx="50%"
            cy="50%"
            data={data}
            dataKey="value"
            innerRadius={55}
            nameKey="name"
            outerRadius={85}
            paddingAngle={2}
            strokeWidth={0}
          >
            {data.map((entry, index) => (
              <Cell fill={entry.color} key={`cell-${index}`} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const item = payload[0]
              return (
                <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-muted-foreground">{item.value} estágio(s)</p>
                </div>
              )
            }}
          />
        </PieChart>
      </ResponsiveContainer>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        {data.map((item) => (
          <div className="flex items-center gap-1.5" key={item.name}>
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-muted-foreground text-xs">
              {item.name} ({item.value})
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
