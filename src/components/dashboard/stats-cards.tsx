'use client'

import {
  AlertTriangle,
  GraduationCap,
  PauseCircle,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import { useMemo } from 'react'

import type { Student } from '@/types'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface StatsCardsProps {
  students: Student[]
}

export function StatsCards({ students }: StatsCardsProps) {
  const stats = useMemo(() => {
    let totalVinculos = 0
    let emCurso = 0
    let trancados = 0
    let concluintes = 0
    let abaixo50 = 0
    let acima75 = 0

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []

      if (vinculos.length === 0) {
        // Fallback: use deprecated top-level fields
        totalVinculos++
        if (student.situacao === 'Cursando') emCurso++
        else if (student.situacao === 'Trancado') trancados++
        else if (student.situacao === 'Concluinte') concluintes++

        if (student.integralizacao_porcentagem_disciplinas < 50) abaixo50++
        if (student.integralizacao_porcentagem_disciplinas >= 75) acima75++
        continue
      }

      for (const vinculo of vinculos) {
        totalVinculos++
        if (vinculo.situacao === 'Cursando') emCurso++
        else if (vinculo.situacao === 'Trancado') trancados++
        else if (vinculo.situacao === 'Concluinte') concluintes++

        if (vinculo.integralizacao_porcentagem_disciplinas < 50) abaixo50++
        if (vinculo.integralizacao_porcentagem_disciplinas >= 75) acima75++
      }
    }

    return [
      {
        icon: Users,
        title: 'Total de Vínculos',
        value: totalVinculos,
        variant: 'default' as const,
      },
      {
        icon: TrendingUp,
        title: 'Em Curso',
        value: emCurso,
        variant: 'emerald' as const,
      },
      {
        icon: PauseCircle,
        title: 'Trancados',
        value: trancados,
        variant: 'amber' as const,
      },
      {
        icon: GraduationCap,
        title: 'Concluintes',
        value: concluintes,
        variant: 'blue' as const,
      },
      {
        icon: AlertTriangle,
        title: 'Integralização < 50%',
        value: abaixo50,
        variant: 'red' as const,
      },
      {
        icon: UserCheck,
        title: 'Integralização > 75%',
        value: acima75,
        variant: 'violet' as const,
      },
    ]
  }, [students])

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <Card className="relative overflow-hidden" key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-muted-foreground text-xs font-medium">
                {stat.title}
              </CardTitle>
              <Icon
                className={`size-4 ${
                  stat.variant === 'emerald'
                    ? 'text-emerald-500'
                    : stat.variant === 'amber'
                      ? 'text-amber-500'
                      : stat.variant === 'blue'
                        ? 'text-blue-500'
                        : stat.variant === 'red'
                          ? 'text-red-500'
                          : stat.variant === 'violet'
                            ? 'text-violet-500'
                            : 'text-muted-foreground'
                }`}
              />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
