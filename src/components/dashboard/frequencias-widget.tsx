'use client'

import { AlertTriangle, ArrowRight, ListChecks, Percent, Users } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'

import type { ApiFrequenciaDTO as Frequencia } from '@/types/api'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { countReprovadoPorFalta, FALTAS_LIMIT_PERCENT } from '@/lib/frequencias'
import { formatNumber, formatPercentValue } from '@/lib/utils'

interface FrequenciasWidgetProps {
  frequencias: Frequencia[]
}

export function FrequenciasWidget({ frequencias }: FrequenciasWidgetProps) {
  const stats = useMemo(() => {
    const total = frequencias.length
    const alunos = new Set(frequencias.map((f) => f.estudanteId)).size

    const disciplinasReprovadas = countReprovadoPorFalta(frequencias)

    const somaPercentual = frequencias.reduce((acc, f) => acc + (f.percentualFaltasTotal ?? 0), 0)
    const mediaPercentual = total > 0 ? formatPercentValue(somaPercentual / total, 1) : '0%'

    return { alunos, disciplinasReprovadas, mediaPercentual, total }
  }, [frequencias])

  if (frequencias.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <ListChecks className="size-4" />
            Resumo de Frequências
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                </TooltipTrigger>
                <TooltipContent className="text-xs" side="top">
                  Panorama geral das frequências importadas
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ImportEmptyState
            description="Importe um relatório de frequências para acompanhar o panorama no dashboard."
            icon={ListChecks}
            secondaryAction={
              <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
                <Link href={routes.frequencias}>
                  Ir para Frequências
                  <ArrowRight className="size-3" />
                </Link>
              </Button>
            }
            tab="frequencias"
            title="Nenhum dado de frequência"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <ListChecks className="size-4" />
          Resumo de Frequências
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64 text-xs" side="top">
                Panorama geral das frequências importadas — mais de {FALTAS_LIMIT_PERCENT}% de
                faltas acumuladas indica reprovação por frequência (25% exato não reprova)
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
        <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
          <Link href={routes.frequencias}>
            Ver detalhes
            <ArrowRight className="size-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <WidgetStat
            description={`${formatNumber(stats.total)} registro${stats.total !== 1 ? 's' : ''} importado${stats.total !== 1 ? 's' : ''}`}
            icon={ListChecks}
            label="Registros"
            value={formatNumber(stats.total)}
            variant="blue"
          />
          <WidgetStat
            description={`${formatNumber(stats.alunos)} estudante${stats.alunos !== 1 ? 's' : ''} acompanhado${stats.alunos !== 1 ? 's' : ''}`}
            icon={Users}
            label="Alunos"
            value={formatNumber(stats.alunos)}
            variant="violet"
          />
          <WidgetStat
            description={`${formatNumber(stats.disciplinasReprovadas)} disciplina${stats.disciplinasReprovadas !== 1 ? 's' : ''} reprovada${stats.disciplinasReprovadas !== 1 ? 's' : ''} por frequência`}
            icon={AlertTriangle}
            label="Reprovados por Frequência"
            value={formatNumber(stats.disciplinasReprovadas)}
            variant="red"
          />
          <WidgetStat
            description="Percentual médio de faltas acumulado"
            icon={Percent}
            label="Média de Faltas"
            value={stats.mediaPercentual}
            variant="amber"
          />
        </div>
      </CardContent>
    </Card>
  )
}

function WidgetStat({
  description,
  icon: Icon,
  label,
  value,
  variant,
}: {
  description: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  variant: 'amber' | 'blue' | 'red' | 'violet'
}) {
  const variants = {
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    violet: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  }

  return (
    <div className="flex items-center gap-3">
      <div className={`rounded-lg p-2 ${variants[variant]}`}>
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs font-medium">{label}</p>
        <p className="text-xl font-bold tabular-nums">{value}</p>
        <p className="text-muted-foreground text-[11px]">{description}</p>
      </div>
    </div>
  )
}
