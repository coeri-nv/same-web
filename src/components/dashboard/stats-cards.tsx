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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface StatsCardsProps {
  students: Student[]
}

const TOOLTIPS: Record<string, string> = {
  Concluintes:
    'Vínculos em fase de conclusão (TCC, Estágio ou Atividades Complementares pendentes)',
  'Em Curso': 'Vínculos com situação Cursando atualmente',
  'Integralização < 50%': 'Vínculos com menos de 50% das disciplinas integralizadas',
  'Integralização > 75%': 'Vínculos com mais de 75% das disciplinas integralizadas',
  'Total de Vínculos': 'Quantidade total de vínculos ativos no sistema',
  Trancados: 'Vínculos com situação Trancado',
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

  const tooltipText = (title: string) => TOOLTIPS[title] ?? ''

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {stats.map((stat) => {
        const Icon = stat.icon
        const tip = tooltipText(stat.title)

        return (
          <Card className="relative overflow-hidden" key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-muted-foreground text-xs font-medium">
                {stat.title}
              </CardTitle>
              {tip ? (
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Icon className={`size-4 ${iconClass(stat.variant)}`} />
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      {tip}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ) : (
                <Icon className={`size-4 ${iconClass(stat.variant)}`} />
              )}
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

function iconClass(variant: string) {
  switch (variant) {
    case 'amber':
      return 'text-amber-500'
    case 'blue':
      return 'text-blue-500'
    case 'emerald':
      return 'text-emerald-500'
    case 'red':
      return 'text-red-500'
    case 'violet':
      return 'text-violet-500'
    default:
      return 'text-muted-foreground'
  }
}
