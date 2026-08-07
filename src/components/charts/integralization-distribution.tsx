'use client'

import { BarChartHorizontal } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { ApiEstudanteDTO as Student } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'
import { flattenStudentVinculos } from '@/lib/utils'

interface IntegralizationDistributionProps {
  students: Student[]
}

export function IntegralizationDistribution({ students }: IntegralizationDistributionProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const rows = flattenStudentVinculos(students)

    const intervals = [
      { max: 10, min: 0, name: '0-10%' },
      { max: 25, min: 10, name: '11-25%' },
      { max: 50, min: 25, name: '26-50%' },
      { max: 75, min: 50, name: '51-75%' },
      { max: 90, min: 75, name: '76-90%' },
      { max: 100, min: 90, name: '91-100%' },
    ]

    return intervals.map((interval) => ({
      name: interval.name,
      value: rows.filter((row) => {
        const pct = row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0
        if (interval.min === 0) {
          return pct >= interval.min && pct <= interval.max
        }
        return pct > interval.min && pct <= interval.max
      }).length,
    }))
  }, [students])

  const { theme } = useTheme()
  const isDarkMode = theme === 'dark'

  const hasData = useMemo(() => data.some((d) => d.value > 0), [data])

  if (!mounted) {
    return (
      <div aria-hidden className="h-62.5 w-full">
        <div className="flex h-full items-center justify-center">
          <div className="bg-muted h-48 w-full animate-pulse rounded-md" />
        </div>
      </div>
    )
  }

  if (!hasData) {
    return (
      <EmptyState
        className="min-h-62.5"
        description="Nenhuma matrícula encontrada para exibir a distribuição de integralização."
        icon={BarChartHorizontal}
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="h-62.5 w-full">
      <ResponsiveContainer height={250} width="100%">
        <BarChart data={data} margin={{ bottom: 0, left: 0, right: 20, top: 0 }}>
          <CartesianGrid
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            axisLine={false}
            dataKey="name"
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const item = payload[0]
              return (
                <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">Faixa: {item.payload.name}</p>
                  <p className="text-muted-foreground">{item.value} matrícula(s)</p>
                </div>
              )
            }}
          />
          <Bar dataKey="value" fill="var(--chart-2)" maxBarSize={40} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
