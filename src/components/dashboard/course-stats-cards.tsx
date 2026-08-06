'use client'

import { BookOpen, Clock } from 'lucide-react'
import { useMemo } from 'react'

import type { ApiCursoDTO as Curso } from '@/types/api'

import { StatsCard } from '@/components/ui/stats-card'
import { formatNumber } from '@/lib/utils'

interface CourseStatsCardsProps {
  cursos: Curso[]
}

export function CourseStatsCards({ cursos }: CourseStatsCardsProps) {
  const stats = useMemo(() => {
    const total = cursos.length

    const somaPrazoNormal = cursos.reduce((acc, c) => acc + c.prazoIntegralizacaoSemestres, 0)
    const mediaPrazoNormal = total > 0 ? (somaPrazoNormal / total).toFixed(1) : null

    const somaPrazoLimite = cursos.reduce((acc, c) => acc + c.prazoLimiteIntegralizacaoSemestres, 0)
    const mediaPrazoLimite = total > 0 ? (somaPrazoLimite / total).toFixed(1) : null

    return { mediaPrazoLimite, mediaPrazoNormal, total }
  }, [cursos])

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatsCard
        description={`${formatNumber(stats.total)} curso${stats.total !== 1 ? 's' : ''} cadastrado${stats.total !== 1 ? 's' : ''}`}
        icon={BookOpen}
        title="Total de Cursos"
        tooltip="Quantidade total de cursos cadastrados no sistema"
        value={stats.total}
        variant="blue"
      />
      <StatsCard
        description={
          stats.mediaPrazoNormal
            ? `Prazo normal: ${stats.mediaPrazoNormal} sem. | Limite: ${stats.mediaPrazoLimite} sem.`
            : '—'
        }
        icon={Clock}
        title="Média de Integralização"
        tooltip="Média do prazo normal e do prazo limite de integralização entre todos os cursos"
        value={stats.mediaPrazoNormal ? `${stats.mediaPrazoNormal} sem.` : '—'}
        variant="violet"
      />
    </div>
  )
}
