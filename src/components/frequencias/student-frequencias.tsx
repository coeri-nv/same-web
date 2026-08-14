'use client'

import { ListChecks } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { Cell, Tooltip as ChartTooltip, Pie, PieChart, ResponsiveContainer } from 'recharts'

import type { ApiFrequenciaDTO as Frequencia } from '@/types/api'

import { FaltasBadge } from '@/components/frequencias/faltas-badge'
import { UcSituationBadge } from '@/components/frequencias/situacao-uc-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  countReprovadoPorFalta,
  FAIXAS_FALTAS,
  FALTAS_LIMIT_PERCENT,
  percentualEmFaixaFaltas,
} from '@/lib/frequencias'
import { cn, formatNumber, formatPercentValue } from '@/lib/utils'

interface FaixaMiniData {
  color: string
  faixa: string
  nivel: string
  percentual: number
  registros: number
}

interface StudentFrequenciasProps {
  /** Filtra as frequências pelo curso da matrícula ativa (perfil com múltiplas matrículas) */
  cursoId?: string
  /** Nome do curso exibido no cabeçalho quando há filtro por curso */
  cursoNome?: string
  frequencias: Frequencia[]
}

/**
 * Frequências section shown on the student profile page.
 * Lists the student's attendance per unidade curricular.
 * When the student has multiple enrollments, only the frequencies of the
 * active course (synchronized with the Matrículas tabs) are shown.
 */
export function StudentFrequencias({ cursoId, cursoNome, frequencias }: StudentFrequenciasProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const frequenciasDoCurso = cursoId
    ? frequencias.filter((f) => f.cursoId === cursoId)
    : frequencias

  const faixaData = useMemo<FaixaMiniData[]>(() => {
    const total = frequenciasDoCurso.length
    return FAIXAS_FALTAS.map((faixa) => {
      const registros = frequenciasDoCurso.filter((f) =>
        percentualEmFaixaFaltas(f.percentualFaltasTotal ?? 0, faixa),
      ).length
      return {
        color: faixa.color,
        faixa: faixa.label,
        nivel: faixa.nivel,
        percentual: total > 0 ? (registros / total) * 100 : 0,
        registros,
      }
    }).filter((item) => item.registros > 0)
  }, [frequenciasDoCurso])

  const stats = useMemo(() => {
    const disciplinas = new Set(frequenciasDoCurso.map((f) => f.unidadeCurricular)).size
    const reprovados = countReprovadoPorFalta(frequenciasDoCurso)
    const somaFaltas = frequenciasDoCurso.reduce((acc, f) => acc + f.faltas, 0)
    return { disciplinas, faltas: somaFaltas, reprovados, total: frequenciasDoCurso.length }
  }, [frequenciasDoCurso])

  if (frequenciasDoCurso.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <ListChecks className="size-4" />
            Frequências
          </CardTitle>
          {cursoNome && <p className="text-muted-foreground text-xs">{cursoNome}</p>}
        </CardHeader>
        <CardContent>
          <EmptyState
            description={
              cursoNome
                ? 'Nenhum registro de frequência encontrado para este curso.'
                : 'Nenhum registro de frequência encontrado para este estudante.'
            }
            icon={ListChecks}
            title="Sem registros de frequência"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <ListChecks className="size-4" />
          Frequências
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground cursor-help text-xs">ⓘ</span>
              </TooltipTrigger>
              <TooltipContent className="text-xs" side="top">
                Registros de frequência do estudante — acima de {FALTAS_LIMIT_PERCENT}% de faltas
                acumuladas indica reprovação por frequência
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
        {cursoNome && <p className="text-muted-foreground text-xs">{cursoNome}</p>}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Resumo + distribuição por faixa */}
        <div className="flex flex-col items-center gap-5 md:flex-row">
          <div className="w-full shrink-0 md:w-56">
            <div className="h-45 w-full">
              {!mounted ? (
                <div className="flex h-full items-center justify-center">
                  <div className="bg-muted h-28 w-28 animate-pulse rounded-full" />
                </div>
              ) : (
                <ResponsiveContainer height={180} width="100%">
                  <PieChart>
                    <Pie
                      cx="50%"
                      cy="50%"
                      data={faixaData}
                      dataKey="registros"
                      innerRadius={45}
                      nameKey="faixa"
                      outerRadius={70}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {faixaData.map((entry, index) => (
                        <Cell fill={entry.color} key={`cell-${index}`} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null
                        const item = payload[0].payload as FaixaMiniData
                        return (
                          <div className="bg-background rounded-lg border px-3 py-2 text-xs shadow-md">
                            <p className="font-medium">{item.faixa}</p>
                            <p className="text-muted-foreground">
                              {formatNumber(item.registros)} registro
                              {item.registros !== 1 ? 's' : ''} —{' '}
                              {formatPercentValue(item.percentual, 1)}
                            </p>
                          </div>
                        )
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 md:justify-start">
              {faixaData.map((item) => (
                <div className="flex items-center gap-1.5" key={item.faixa}>
                  <div
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-muted-foreground text-[10px]">{item.nivel}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3">
            <SummaryPill label="Registros" value={formatNumber(stats.total)} />
            <SummaryPill label="Disciplinas" value={formatNumber(stats.disciplinas)} />
            <SummaryPill
              danger={stats.reprovados > 0}
              label="Reprovados"
              value={formatNumber(stats.reprovados)}
            />
          </div>
        </div>

        {/* Records */}
        <div className="rounded-lg border">
          <div className="max-h-[65vh] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-background sticky top-0 z-10">
                <tr className="bg-muted/50 border-b">
                  <ThWithTooltip tooltip="Unidade curricular cursada pelo estudante">
                    Disciplina
                  </ThWithTooltip>
                  <ThWithTooltip tooltip="Turma/classe da disciplina">Turma</ThWithTooltip>
                  <ThWithTooltip
                    className="hidden sm:table-cell"
                    tooltip="Professor responsável pela disciplina"
                  >
                    Professor
                  </ThWithTooltip>
                  <ThWithTooltip tooltip="Total de faltas em relação às aulas do período (faltas / aulas)">
                    Faltas
                  </ThWithTooltip>
                  <ThWithTooltip tooltip="Percentual de faltas no período — a reprovação por frequência é avaliada pelo percentual total">
                    % Período
                  </ThWithTooltip>
                  <ThWithTooltip
                    className="hidden sm:table-cell"
                    tooltip={`Percentual de faltas acumulado — acima de ${FALTAS_LIMIT_PERCENT}% indica reprovação por frequência (25% exato não reprova)`}
                  >
                    % Total
                  </ThWithTooltip>
                  <ThWithTooltip
                    className="hidden sm:table-cell"
                    tooltip="Situação atual da unidade curricular"
                  >
                    Situação
                  </ThWithTooltip>
                </tr>
              </thead>
              <tbody>
                {frequenciasDoCurso.map((f) => (
                  <tr className="border-b last:border-b-0" key={f.id}>
                    <td className="px-3 py-2 font-medium">{f.unidadeCurricular}</td>
                    <td className="px-3 py-2 font-mono">{f.classe ?? '—'}</td>
                    <td className="text-muted-foreground hidden max-w-40 truncate px-3 py-2 sm:table-cell">
                      {f.professor}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {f.faltas} / {f.quantidadeAulas ?? '—'}
                    </td>
                    <td className="text-muted-foreground px-3 py-2 tabular-nums">
                      {formatPercentValue(f.percentualFaltasNoPeriodo ?? 0, 1)}
                    </td>
                    <td className="hidden px-3 py-2 sm:table-cell">
                      <FaltasBadge percent={f.percentualFaltasTotal} />
                    </td>
                    <td className="hidden px-3 py-2 sm:table-cell">
                      <UcSituationBadge situacao={f.situacaoUC} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function SummaryPill({ danger, label, value }: { danger?: boolean; label: string; value: string }) {
  return (
    <div
      className={cn(
        'rounded-lg border px-3 py-2',
        danger
          ? 'border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/20'
          : 'bg-muted/30',
      )}
    >
      <p className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
        {label}
      </p>
      <p
        className={cn('text-lg font-bold tabular-nums', danger && 'text-red-600 dark:text-red-400')}
      >
        {value}
      </p>
    </div>
  )
}

function ThWithTooltip({
  children,
  className,
  tooltip,
}: {
  children: ReactNode
  className?: string
  tooltip: string
}) {
  return (
    <th className={cn('px-3 py-2 font-medium', className)}>
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">{children}</div>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="top">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </th>
  )
}
