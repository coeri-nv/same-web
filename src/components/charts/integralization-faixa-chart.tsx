'use client'

import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import type { Student } from '@/types'

const COLORS = {
  'Abaixo de 50%': '#ef4444',
  'Acima de 75%': '#22c55e',
  'Entre 50% e 75%': '#f59e0b',
}

interface IntegralizationFaixaChartProps {
  students: Student[]
}

export function IntegralizationFaixaChart({ students }: IntegralizationFaixaChartProps) {
  const data = useMemo(() => {
    const acima75 = students.filter((s) => s.integralizacao_porcentagem_disciplinas >= 75).length
    const entre50e75 = students.filter(
      (s) =>
        s.integralizacao_porcentagem_disciplinas >= 50 &&
        s.integralizacao_porcentagem_disciplinas < 75,
    ).length
    const abaixo50 = students.filter((s) => s.integralizacao_porcentagem_disciplinas < 50).length

    return [
      { color: COLORS['Acima de 75%'], name: 'Acima de 75%', value: acima75 },
      { color: COLORS['Entre 50% e 75%'], name: 'Entre 50% e 75%', value: entre50e75 },
      { color: COLORS['Abaixo de 50%'], name: 'Abaixo de 50%', value: abaixo50 },
    ]
  }, [students])

  return (
    <div className="h-62.5 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <PieChart>
          <Pie
            cx="50%"
            cy="50%"
            data={data}
            dataKey="value"
            innerRadius={55}
            nameKey="name"
            outerRadius={85}
            paddingAngle={3}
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
                  <p className="text-muted-foreground">{item.value} estudante(s)</p>
                </div>
              )
            }}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Legend */}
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
