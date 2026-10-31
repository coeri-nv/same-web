'use client'

import { BookOpen } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'

interface CursoData {
  /** Nome original completo (exibido no tooltip) */
  fullName: string
  /** Nome comprimido (exibido na barra) */
  name: string
  value: number
}

interface EstagiosPorCursoProps {
  estagios: Estagio[]
  /** Limite de barras antes de agrupar o restante em "Outros" */
  maxBars?: number
}

/** Ranking de estágios por curso do relatório (barras horizontais). */
export function EstagiosPorCurso({ estagios, maxBars = 6 }: EstagiosPorCursoProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const estagio of estagios) {
      const nome = estagio.cursoNome ?? estagio.cursoCodigo
      if (!nome) continue
      counts[nome] = (counts[nome] || 0) + 1
    }
    const sorted = Object.entries(counts)
      .map(([nome, value]) => ({
        fullName: nome,
        name: compressCourseName(nome),
        value,
      }))
      .sort((a, b) => b.value - a.value)

    if (sorted.length > maxBars) {
      const top = sorted.slice(0, maxBars)
      const outros = sorted.slice(maxBars).reduce((acc, item) => acc + item.value, 0)
      if (outros > 0) {
        top.push({ fullName: 'Outros', name: 'Outros', value: outros })
      }
      return top
    }

    return sorted
  }, [estagios, maxBars])

  const yAxisWidth = useMemo(() => {
    const longestName = data.reduce((max, item) => Math.max(max, item.name.length), 0)
    return Math.max(110, Math.min(longestName * 7 + 20, 220))
  }, [data])

  const { theme } = useTheme()
  const isDarkMode = theme === 'dark'

  if (!mounted) {
    return (
      <div aria-hidden className="h-62.5 w-full">
        <div className="flex h-full items-center justify-center">
          <div className="bg-muted h-48 w-full animate-pulse rounded-md" />
        </div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <EmptyState
        className="min-h-62.5"
        description="Nenhum estágio encontrado para exibir a distribuição por curso."
        icon={BookOpen}
        title="Nenhum dado disponível"
      />
    )
  }

  return (
    <div className="h-62.5 w-full">
      <ResponsiveContainer height={250} width="100%">
        <BarChart data={data} layout="vertical" margin={{ bottom: 0, left: 0, right: 20, top: 0 }}>
          <CartesianGrid
            horizontal={false}
            stroke={isDarkMode ? 'var(--muted-foreground)' : 'var(--foreground)'}
            strokeDasharray="3 3"
          />
          <XAxis
            allowDecimals={false}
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
            width={yAxisWidth}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const item = payload[0]
              const dataItem = item.payload as CursoData
              return (
                <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{dataItem.fullName}</p>
                  <p className="text-muted-foreground">{item.value} estágio(s)</p>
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

/**
 * Comprime nomes de curso longos dos snapshots do relatório de estágios —
 * mesmo critério do gráfico "Estudantes por Curso".
 */
function compressCourseName(rawName: string): string {
  let name = rawName.split(' em ')[1] || rawName

  name = name
    .replace(/^Bacharelado em /i, 'Bach. ')
    .replace(/^Licenciatura em /i, 'Lic. ')
    .replace(/^Tecnologia em /i, 'Tec. ')
    .replace(/^Técnico em /i, 'Téc. ')
    .trim()

  name = name
    .replace(/Análise e Desenvolvimento de Sistemas/gi, 'TADS')
    .replace(/Ciência da Computação/gi, 'Ciên. Comput.')
    .replace(/Engenharia de Software/gi, 'Eng. Software')
    .replace(/Sistemas de Informação/gi, 'Sist. Informação')
    .replace(/Informática para Internet/gi, 'Info. Internet')

  const MAX_LENGTH = 22
  if (name.length > MAX_LENGTH) {
    const words = name.split(/\s+/)
    let compressed: string
    if (words.length > 3) {
      compressed = words
        .map((word, i) => {
          if (i < 2) return word
          if (word.length <= 3) return word
          return word.charAt(0) + '.'
        })
        .join(' ')
    } else {
      compressed = words[0] + ' ' + words[1].charAt(0) + '. ' + words[2]
    }

    if (compressed.length < name.length) {
      name = compressed
    }

    if (name.length > MAX_LENGTH + 3) {
      name = name.slice(0, MAX_LENGTH - 1) + '…'
    }
  }

  return name
}
