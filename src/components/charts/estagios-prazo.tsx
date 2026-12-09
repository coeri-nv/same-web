'use client'

import { Briefcase } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'
import { contarPorPrazo } from '@/lib/estagios'

const GRUPO_COLORS: Record<string, string> = {
  Atrasado: '#ef4444',
  Finalizado: '#14b8a6',
  Futuro: '#3b82f6',
  'No prazo': '#22c55e',
  'Sem previsão': '#94a3b8',
}

interface EstagiosPrazoProps {
  estagios: Estagio[]
}

/**
 * Donut do status de prazo dos estágios, com as mesmas categorias dos cards
 * (ver `contarPorPrazo`): atrasados, sem previsão (só em andamento), no prazo,
 * futuros e finalizados (todo estágio com data de fechamento).
 */
export function EstagiosPrazo({ estagios }: EstagiosPrazoProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const contagem = contarPorPrazo(estagios)
    // Ordem fixa das fatias: o que exige atenção primeiro. Categorias zeradas
    // não aparecem no donut nem na legenda.
    return [
      { color: GRUPO_COLORS.Atrasado, name: 'Atrasado', value: contagem.atrasado },
      { color: GRUPO_COLORS['Sem previsão'], name: 'Sem previsão', value: contagem.sem_previsao },
      { color: GRUPO_COLORS['No prazo'], name: 'No prazo', value: contagem.no_prazo },
      { color: GRUPO_COLORS.Futuro, name: 'Futuro', value: contagem.futuro },
      { color: GRUPO_COLORS.Finalizado, name: 'Finalizado', value: contagem.finalizado },
    ].filter((item) => item.value > 0)
  }, [estagios])

  if (!mounted) {
    return (
      <div aria-hidden className="h-52 w-full">
        <div className="flex h-full items-center justify-center">
          <div className="bg-muted h-32 w-32 animate-pulse rounded-full" />
        </div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <EmptyState
        className="min-h-52"
        description="Nenhum estágio encontrado para exibir a distribuição por prazo."
        icon={Briefcase}
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="h-52 w-full">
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
