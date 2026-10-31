'use client'

import { ArrowRight, Briefcase, CalendarClock, CalendarPlus, CircleCheck } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { contarPorPrazo } from '@/lib/estagios'
import { formatPercent } from '@/lib/utils'

interface EstagiosWidgetProps {
  estagios: Estagio[]
}

/**
 * Resumo de estágios para o dashboard, com foco no prazo:
 * Em dia / Atrasados / Futuros — em linha com a página /estagios.
 */
export function EstagiosWidget({ estagios }: EstagiosWidgetProps) {
  const stats = useMemo(() => {
    const total = estagios.length
    const { atrasado: atrasados, em_dia: emDia, futuro: futuros } = contarPorPrazo(estagios)
    const finalizados = estagios.filter((e) => e.dataFechamento).length

    return { atrasados, emDia, finalizados, futuros, total }
  }, [estagios])

  if (estagios.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Briefcase className="size-4" />
            Resumo de Estágios
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
                </TooltipTrigger>
                <TooltipContent className="text-xs" side="top">
                  Panorama dos estágios importados do relatório de estágios
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ImportEmptyState
            description="Importe um relatório de estágios para acompanhar o panorama no dashboard."
            icon={Briefcase}
            secondaryAction={
              <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
                <Link href={routes.estagios}>
                  Ir para Estágios
                  <ArrowRight className="size-3" />
                </Link>
              </Button>
            }
            tab="estagios"
            title="Nenhum dado de estágio"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Briefcase className="size-4" />
          Resumo de Estágios
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64 text-xs" side="top">
                Em dia: em andamento ou finalizado; Atrasado: previsão de encerramento vencida sem
                fechamento; Futuro: início no futuro (mesma regra da página /estagios)
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
        <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
          <Link href={routes.estagios}>
            Ver detalhes
            <ArrowRight className="size-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <WidgetStat
            description={`${formatPercent(stats.emDia, stats.total)} dos estágios`}
            icon={CircleCheck}
            label="Em dia"
            value={stats.emDia}
            variant="emerald"
          />
          <WidgetStat
            description={`${formatPercent(stats.atrasados, stats.total)} com previsão vencida`}
            icon={CalendarClock}
            label="Atrasados"
            value={stats.atrasados}
            variant="red"
          />
          <WidgetStat
            description={`${formatPercent(stats.futuros, stats.total)} com início no futuro`}
            icon={CalendarPlus}
            label="Futuros"
            value={stats.futuros}
            variant="blue"
          />
          <WidgetStat
            description={`${formatPercent(stats.finalizados, stats.total)} com fechamento`}
            icon={Briefcase}
            label="Total"
            value={stats.total}
            variant="violet"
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
  value: number
  variant: 'blue' | 'emerald' | 'red' | 'violet'
}) {
  const variants = {
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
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
