'use client'

import { useTheme } from 'next-themes'
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { ApiEstudanteDTO as Student } from '@/types/api'

import { flattenStudentVinculos } from '@/lib/utils'

interface StudentsByCourseProps {
  maxBars?: number
  students: Student[]
}

export function StudentsByCourse({ maxBars = 8, students }: StudentsByCourseProps) {
  const data = useMemo(() => {
    const rows = flattenStudentVinculos(students)
    const counts: Record<string, number> = {}
    rows.forEach((row) => {
      counts[row.vinculo.curso.nome] = (counts[row.vinculo.curso.nome] || 0) + 1
    })
    const sorted = Object.entries(counts)
      .map(([name, value]) => ({ name: name.split(' em ')[1] || name, value }))
      .sort((a, b) => b.value - a.value)

    // Limit bars: top N as individual bars, rest grouped as "Outros"
    if (sorted.length > maxBars) {
      const top = sorted.slice(0, maxBars)
      const outros = sorted.slice(maxBars).reduce((acc, item) => acc + item.value, 0)
      if (outros > 0) {
        top.push({ name: 'Outros', value: outros })
      }
      return top
    }

    return sorted
  }, [maxBars, students])

  const { theme } = useTheme()
  const isDarkMode = theme === 'dark'

  return (
    <div className="h-62.5 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} layout="vertical" margin={{ bottom: 0, left: 0, right: 20, top: 0 }}>
          <CartesianGrid
            horizontal={false}
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            strokeDasharray="3 3"
          />
          <XAxis
            axisLine={false}
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            tick={{ fontSize: 11 }}
            tickLine={false}
            type="number"
          />
          <YAxis
            axisLine={false}
            dataKey="name"
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            tick={{ fontSize: 11 }}
            tickLine={false}
            type="category"
            width={130}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const item = payload[0]
              return (
                <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{item.payload.name}</p>
                  <p className="text-muted-foreground">{item.value} matrícula(s)</p>
                </div>
              )
            }}
          />
          <Bar dataKey="value" fill="var(--chart-2)" maxBarSize={20} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
