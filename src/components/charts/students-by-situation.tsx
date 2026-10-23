'use client'

import { Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import type { ApiEstudanteDTO as Student } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'
import { flattenStudentVinculos } from '@/lib/utils'

const COLORS: Record<string, string> = {
  'Aluno especial': '#ec4899',
  Concluído: '#84cc16',
  Desligado: '#6b7280',
  'Em curso': '#22c55e',
  Evadido: '#ef4444',
  'Integralizado em fase escolar': '#3b82f6',
  Ouvinte: '#14b8a6',
  'Regime domiciliar': '#8b5cf6',
  Trancado: '#f59e0b',
}

interface StudentsBySituationProps {
  students: Student[]
}

export function StudentsBySituation({ students }: StudentsBySituationProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const rows = flattenStudentVinculos(students)
    const counts: Record<string, number> = {}
    rows.forEach((row) => {
      counts[row.vinculo.situacao] = (counts[row.vinculo.situacao] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({
      color: COLORS[name as keyof typeof COLORS] || '#6b7280',
      name,
      value,
    }))
  }, [students])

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
        description="Nenhuma matrícula encontrada para exibir a distribuição por situação."
        icon={Users}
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
                  <p className="text-muted-foreground">{item.value} matrícula(s)</p>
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
