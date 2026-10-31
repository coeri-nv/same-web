'use client'

import { BookOpen } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { ApiEstudanteDTO as Student } from '@/types/api'

import { EmptyState } from '@/components/ui/empty-state'
import { flattenStudentVinculos } from '@/lib/utils'

interface CourseData {
  /** Nome original completo (exibido no tooltip) */
  fullName: string
  /** Nome comprimido (exibido na barra) */
  name: string
  value: number
}

interface StudentsByCourseProps {
  maxBars?: number
  students: Student[]
}

export function StudentsByCourse({ maxBars = 8, students }: StudentsByCourseProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const data = useMemo(() => {
    const rows = flattenStudentVinculos(students)
    const counts: Record<string, number> = {}
    rows.forEach((row) => {
      counts[row.vinculo.curso.nome] = (counts[row.vinculo.curso.nome] || 0) + 1
    })
    const sorted = Object.entries(counts)
      .map(([name, value]) => ({
        fullName: name.split(' em ')[1] || name,
        name: compressCourseName(name),
        value,
      }))
      .sort((a, b) => b.value - a.value)

    // Limit bars: top N as individual bars, rest grouped as "Outros"
    if (sorted.length > maxBars) {
      const top = sorted.slice(0, maxBars)
      const outros = sorted.slice(maxBars).reduce((acc, item) => acc + item.value, 0)
      if (outros > 0) {
        top.push({ fullName: 'Outros', name: 'Outros', value: outros })
      }
      return top
    }

    return sorted
  }, [maxBars, students])

  // Calcula a largura dinâmica do eixo Y baseada no maior nome comprimido
  const yAxisWidth = useMemo(() => {
    const longestName = data.reduce((max, item) => Math.max(max, item.name.length), 0)
    // ~7px por caractere com fonte 11px + 20px de padding
    return Math.max(130, Math.min(longestName * 7 + 20, 250))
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
        description="Nenhuma matrícula encontrada para exibir a distribuição por curso."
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
              const dataItem = item.payload as CourseData
              return (
                <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                  <p className="font-medium">{dataItem.fullName}</p>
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

/**
 * Comprime nomes de curso longos de forma inteligente:
 * 1. Extrai a parte significativa após " em " (ex: "Bacharelado em Adm" → "Adm")
 * 2. Abrevia prefixos acadêmicos comuns (Bacharelado → Bach., Licenciatura → Lic., etc.)
 * 3. Substitui expressões longas conhecidas por siglas (TADS, etc.)
 * 4. Se ainda exceder o limite, mantém palavras-chave e abrevia o restante
 */
function compressCourseName(rawName: string): string {
  // Extrai a parte após " em " (ex: "Bacharelado em Administração" → "Administração")
  let name = rawName.split(' em ')[1] || rawName

  // Passo 1: abreviações de prefixos acadêmicos comuns
  name = name
    .replace(/^Curso Superior de Tecnologia em /i, 'CST ')
    .replace(/^Bacharelado em /i, 'Bach. ')
    .replace(/^Licenciatura em /i, 'Lic. ')
    .replace(/^Tecnologia em /i, 'Tec. ')
    .replace(/^Técnico em /i, 'Téc. ')
    .replace(/^Superior de /i, 'Sup. ')
    .replace(/ - Tecnologia$/i, '')
    .replace(/ - Tecnólogo$/i, '')
    .trim()

  // Passo 2: substitui expressões longas conhecidas por siglas
  name = name
    .replace(/Análise e Desenvolvimento de Sistemas/gi, 'TADS')
    .replace(/Ciência da Computação/gi, 'Ciên. Comput.')
    .replace(/Engenharia de Software/gi, 'Eng. Software')
    .replace(/Sistemas de Informação/gi, 'Sist. Informação')
    .replace(/Desenvolvimento de Sistemas/gi, 'Desenv. Sistemas')

  // Passo 3: se ainda estiver longo, aplica compressão por palavras
  const MAX_LENGTH = 22
  if (name.length > MAX_LENGTH) {
    const words = name.split(/\s+/)
    // Tenta manter as primeiras 2 palavras completas e abreviar as demais
    let compressed: string
    if (words.length > 3) {
      compressed = words
        .map((word, i) => {
          if (i < 2) return word // mantém as 2 primeiras
          // Abrevia palavras curtas (preposições/artigos) completamente
          if (word.length <= 3) return word
          // Abrevia palavras longas para a inicial + '.'
          return word.charAt(0) + '.'
        })
        .join(' ')
    } else {
      // 3 palavras: mantém 1ª e 3ª, abrevia a do meio
      compressed = words[0] + ' ' + words[1].charAt(0) + '. ' + words[2]
    }

    if (compressed.length < name.length) {
      name = compressed
    }

    // Fallback: truncamento com '…' se ainda estiver longo
    if (name.length > MAX_LENGTH + 3) {
      name = name.slice(0, MAX_LENGTH - 1) + '…'
    }
  }

  return name
}
