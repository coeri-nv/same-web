'use client'

import {
  AlertTriangle,
  BarChart3,
  GraduationCap,
  PauseCircle,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import { useMemo } from 'react'

import type { ApiEstudanteDTO as Student } from '@/types/api'

import { StatsCard } from '@/components/ui/stats-card'
import { formatNumber } from '@/lib/utils'

interface StatsCardsProps {
  students: Student[]
}

export function StatsCards({ students }: StatsCardsProps) {
  const stats = useMemo(() => {
    let total = 0
    let emCurso = 0
    let trancados = 0
    let integralizados = 0
    let abaixo50 = 0
    let acima75 = 0

    for (const student of students) {
      for (const matricula of student.matriculas) {
        total++
        if (matricula.situacao === 'Em curso') emCurso++
        else if (matricula.situacao === 'Trancado') trancados++
        else if (matricula.situacao === 'Integralizado em fase escolar') integralizados++

        if (matricula.integralizacaoPorcentagemDisciplinas < 50) abaixo50++
        if (matricula.integralizacaoPorcentagemDisciplinas >= 75) acima75++
      }
    }

    return [
      {
        description: `${formatNumber(students.length)} estudante${students.length !== 1 ? 's' : ''} cadastrado${students.length !== 1 ? 's' : ''}`,
        icon: Users,
        title: 'Total de Estudantes',
        tooltip: 'Quantidade de estudantes cadastrados no sistema',
        value: students.length,
        variant: 'blue' as const,
      },
      {
        description: `${formatNumber(total)} matrícula${total !== 1 ? 's' : ''} ativa${total !== 1 ? 's' : ''}`,
        icon: BarChart3,
        title: 'Total de Matrículas',
        tooltip: 'Quantidade total de matrículas ativas no sistema',
        value: total,
        variant: 'violet' as const,
      },
      {
        description: `${total > 0 ? ((emCurso / total) * 100).toFixed(0) : 0}% das matrículas`,
        icon: TrendingUp,
        title: 'Em Curso',
        tooltip: 'Matrículas com situação Em curso atualmente',
        value: emCurso,
        variant: 'emerald' as const,
      },
      {
        description: `${total > 0 ? ((trancados / total) * 100).toFixed(0) : 0}% das matrículas`,
        icon: PauseCircle,
        title: 'Trancados',
        tooltip: 'Matrículas com situação Trancado',
        value: trancados,
        variant: 'amber' as const,
      },
      {
        description: `${formatNumber(integralizados)} matrícula${integralizados !== 1 ? 's' : ''} integralizada${integralizados !== 1 ? 's' : ''}`,
        icon: GraduationCap,
        title: 'Integralizado',
        tooltip: 'Matrículas com situação Integralizado em fase escolar',
        value: integralizados,
        variant: 'blue' as const,
      },
      {
        description: `${total > 0 ? ((abaixo50 / total) * 100).toFixed(0) : 0}% das matrículas`,
        icon: AlertTriangle,
        title: 'Integralização < 50%',
        tooltip: 'Matrículas com menos de 50% das disciplinas integralizadas',
        value: abaixo50,
        variant: 'red' as const,
      },
      {
        description: `${total > 0 ? ((acima75 / total) * 100).toFixed(0) : 0}% das matrículas`,
        icon: UserCheck,
        title: 'Integralização > 75%',
        tooltip: 'Matrículas com mais de 75% das disciplinas integralizadas',
        value: acima75,
        variant: 'violet' as const,
      },
    ]
  }, [students])

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 2xl:grid-cols-7">
      {stats.map((stat) => (
        <StatsCard
          description={stat.description}
          icon={stat.icon}
          key={stat.title}
          title={stat.title}
          tooltip={stat.tooltip}
          value={stat.value}
          variant={stat.variant}
        />
      ))}
    </div>
  )
}
