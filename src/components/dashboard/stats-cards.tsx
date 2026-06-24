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
    const total = students.length
    const emCurso = students.filter((s) => s.situacao === 'Cursando').length
    const trancados = students.filter((s) => s.situacao === 'Trancado').length
    const concluintes = students.filter((s) => s.situacao === 'Concluinte').length
    const abaixo50 = students.filter((s) => s.integralizacao_porcentagem_disciplinas < 50).length
    const acima75 = students.filter((s) => s.integralizacao_porcentagem_disciplinas >= 75).length

    return [
      {
        icon: Users,
        title: 'Total de Estudantes',
        value: total,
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
                className={`h-4 w-4 ${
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
