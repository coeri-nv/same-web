'use client'

import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CircleCheck,
  CircleHelp,
} from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'

import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { resumirPrazosExibicao } from '@/lib/estagios'
import { formatPercent } from '@/lib/utils'

interface EstagiosWidgetProps {
  estagios: Estagio[]
}

/**
 * Resumo de estágios para o dashboard, com foco no prazo: atrasados, no prazo,
 * sem previsão, futuros, finalizados e total — em linha com a página /estagios.
 */
export function EstagiosWidget({ estagios }: EstagiosWidgetProps) {
  const stats = useMemo(() => {
    // Mesmas categorias do gráfico "Estágios por Prazo" — ver `resumirPrazosExibicao`.
    const resumo = resumirPrazosExibicao(estagios)

    return {
      atrasados: resumo.atrasados,
      finalizados: resumo.finalizados,
      finalizadosComAtraso: resumo.fechadosComAtraso,
      futuros: resumo.futuros,
      noPrazo: resumo.noPrazo,
      semPrevisao: resumo.semPrevisao,
      total: resumo.total,
    }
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
                Atrasado: previsão de encerramento vencida sem fechamento; No prazo: em andamento
                com previsão vigente; Finalizados: registros com data de fechamento; Sem previsão:
                estágio em andamento sem previsão de encerramento; Futuro: início no futuro (mesma
                regra da página /estagios)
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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <WidgetStat
            description={`${formatPercent(stats.atrasados, stats.total)} com previsão vencida`}
            icon={CalendarClock}
            label="Atrasados"
            value={stats.atrasados}
            variant="red"
          />
          <WidgetStat
            description={`${formatPercent(stats.noPrazo, stats.total)} em andamento no prazo`}
            icon={CircleCheck}
            label="No prazo"
            value={stats.noPrazo}
            variant="emerald"
          />
          <WidgetStat
            description={`${formatPercent(stats.semPrevisao, stats.total)} em andamento sem previsão`}
            icon={CircleHelp}
            label="Sem previsão"
            value={stats.semPrevisao}
            variant="amber"
          />
          <WidgetStat
            description={`${formatPercent(stats.futuros, stats.total)} com início no futuro`}
            icon={CalendarPlus}
            label="Futuros"
            value={stats.futuros}
            variant="blue"
          />
          <WidgetStat
            description={`${formatPercent(stats.finalizadosComAtraso, stats.finalizados)} dos fechados fecharam após a previsão`}
            icon={CalendarCheck}
            label="Finalizados"
            value={stats.finalizados}
            variant="violet"
          />
          <WidgetStat
            description="Estágios registrados no relatório"
            icon={Briefcase}
            label="Total"
            value={stats.total}
            variant="slate"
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
  variant: 'amber' | 'blue' | 'emerald' | 'red' | 'slate' | 'violet'
}) {
  const variants = {
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300',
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
