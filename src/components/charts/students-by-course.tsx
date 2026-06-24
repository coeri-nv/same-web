'use client'

import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { Student } from '@/types'

interface StudentsByCourseProps {
  students: Student[]
}

export function StudentsByCourse({ students }: StudentsByCourseProps) {
  const data = useMemo(() => {
    const counts: Record<string, number> = {}
    students.forEach((s) => {
      counts[s.curso] = (counts[s.curso] || 0) + 1
    })
    return Object.entries(counts)
      .map(([name, value]) => ({ name: name.split(' em ')[1] || name, value }))
      .sort((a, b) => b.value - a.value)
  }, [students])

  return (
    <div className="h-62.5 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} layout="vertical" margin={{ bottom: 0, left: 0, right: 20, top: 0 }}>
          <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
          <XAxis
            axisLine={false}
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 11 }}
            tickLine={false}
            type="number"
          />
          <YAxis
            axisLine={false}
            dataKey="name"
            stroke="hsl(var(--muted-foreground))"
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
                  <p className="text-muted-foreground">{item.value} estudante(s)</p>
                </div>
              )
            }}
          />
          <Bar dataKey="value" fill="hsl(var(--chart-1))" maxBarSize={20} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
