'use client'

import { AlertTriangle, CalendarClock, Clock, Eye, Gauge, Signal } from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Curso, Student, StudentEnrollment } from '@/types'

import { ObservationCard } from '@/components/observation-card'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { getLevelFromPercent, LevelBadge } from '@/components/ui/level-badge'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { dynamicRoutes } from '@/config/routes'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cursos as cursosMock } from '@/lib/mocks/courses'
import { students } from '@/lib/mocks/students'
import { cn, getStudentCourses, studentHasCourse } from '@/lib/utils'

interface TimeMonitorInfo {
  course: Curso
  elapsedPercent: number
  ingressDate: Date
  limitEndDate: Date
  periodoEntrada: string
  remainingDays: number
  student: Student
  totalDays: number
  vinculo?: StudentEnrollment
}

const PAGE_SIZE = 10

export function TempoIntegralizacaoContent() {
  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))
  const [levelFilter, setLevelFilter] = useQueryState('nivel', parseAsString.withDefault('all'))

  const cursoMap = useMemo(() => getCursoMap(cursosMock), [])

  const monitorData = useMemo(() => {
    const now = new Date()
    const result: TimeMonitorInfo[] = []

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []

      if (vinculos.length === 0) {
        // Fallback: use deprecated top-level fields
        const course = cursoMap.get(student.cursoId)
        if (!course) continue

        const ingressDate = new Date(student.data_de_ingresso)

        const limitEndDate = new Date(ingressDate)
        limitEndDate.setMonth(limitEndDate.getMonth() + course.limite_maximo_meses)

        const totalDays = Math.round(
          (limitEndDate.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24),
        )
        const elapsedDays = Math.min(
          totalDays,
          Math.round((now.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24)),
        )
        const elapsedPercent = (elapsedDays / totalDays) * 100
        const remainingDays = Math.max(0, totalDays - elapsedDays)

        result.push({
          course,
          elapsedPercent,
          ingressDate,
          limitEndDate,
          periodoEntrada: student.periodo_entrada,
          remainingDays,
          student,
          totalDays,
        })
        continue
      }

      for (const vinculo of vinculos) {
        const course = cursoMap.get(vinculo.cursoId)
        if (!course) continue

        const ingressDate = new Date(vinculo.data_de_ingresso)

        const limitEndDate = new Date(ingressDate)
        limitEndDate.setMonth(limitEndDate.getMonth() + course.limite_maximo_meses)

        const totalDays = Math.round(
          (limitEndDate.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24),
        )
        const elapsedDays = Math.min(
          totalDays,
          Math.round((now.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24)),
        )
        const elapsedPercent = (elapsedDays / totalDays) * 100
        const remainingDays = Math.max(0, totalDays - elapsedDays)

        result.push({
          course,
          elapsedPercent,
          ingressDate,
          limitEndDate,
          periodoEntrada: vinculo.periodo_entrada,
          remainingDays,
          student,
          totalDays,
          vinculo,
        })
      }
    }

    // Sort by closest to limit (highest elapsed % first)
    result.sort((a, b) => b.elapsedPercent - a.elapsedPercent)

    return result
  }, [cursoMap])

  const filteredData = useMemo(() => {
    return monitorData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (!studentHasCourse(info.student, courseFilter)) return false
      if (periodFilter !== 'all' && info.periodoEntrada !== periodFilter) return false
      if (levelFilter !== 'all' && getLevelFromPercent(info.elapsedPercent) !== levelFilter)
        return false
      return true
    })
  }, [monitorData, search, courseFilter, periodFilter, levelFilter])

  // Stats
  const stats = useMemo(() => {
    const data = filteredData
    const critico = data.filter((s) => getLevelFromPercent(s.elapsedPercent) === 'critico').length
    const atencao = data.filter((s) => getLevelFromPercent(s.elapsedPercent) === 'atencao').length
    const normal = data.filter((s) => getLevelFromPercent(s.elapsedPercent) === 'normal').length
    return { atencao, critico, normal }
  }, [filteredData])

  const columns: Column<TimeMonitorInfo>[] = [
    {
      accessorKey: 'student.nome_estudante',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.student.nome_estudante}</p>
          <p className="text-muted-foreground text-[10px]">{row.student.matricula}</p>
        </div>
      ),
      exportAccessor: (row) => `${row.student.nome_estudante} (${row.student.matricula})`,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome_estudante,
    },
    {
      accessorKey: 'student.curso',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">
          {getStudentCourses(row.student)}
        </span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-45 truncate',
      exportAccessor: (row) => getStudentCourses(row.student),
      header: 'Cursos',
      sortable: true,
      sortValue: (row) => getStudentCourses(row.student),
    },
    {
      accessorKey: 'nivel',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        return <LevelBadge level={level} size="sm" />
      },
      exportAccessor: (row) => getLevelFromPercent(row.elapsedPercent),
      header: 'Nível',
    },
    {
      accessorKey: 'ingressDate',
      cell: (row) => formatDate(row.ingressDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.ingressDate),
      header: 'Ingresso',
    },
    {
      accessorKey: 'limitEndDate',
      cell: (row) => formatDate(row.limitEndDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.limitEndDate),
      header: 'Limite Máx.',
    },
    {
      accessorKey: 'remainingDays',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        const isPastLimit = row.remainingDays === 0
        return (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-xs font-medium',
              level === 'critico' && 'text-red-600 dark:text-red-400',
              level === 'atencao' && 'text-amber-600 dark:text-amber-400',
              level === 'normal' && 'text-emerald-600 dark:text-emerald-400',
            )}
          >
            <CalendarClock className="size-3" />
            {isPastLimit ? 'Limite excedido' : formatDays(row.remainingDays)}
          </span>
        )
      },
      exportAccessor: (row) => {
        if (row.remainingDays === 0) return 'Limite excedido'
        return formatDays(row.remainingDays)
      },
      header: 'Tempo Restante',
      sortable: true,
    },
    {
      accessorKey: 'elapsedPercent',
      cell: (row) => {
        const level = getLevelFromPercent(row.elapsedPercent)
        return (
          <div className="flex items-center gap-2">
            <div className="bg-muted h-1.5 w-full max-w-16 overflow-hidden rounded-full">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  level === 'critico' && 'bg-red-500',
                  level === 'atencao' && 'bg-amber-500',
                  level === 'normal' && 'bg-emerald-500',
                )}
                style={{ width: `${Math.min(100, row.elapsedPercent)}%` }}
              />
            </div>
            <span className="text-muted-foreground min-w-[3ch] text-[11px] tabular-nums">
              {row.elapsedPercent.toFixed(0)}%
            </span>
          </div>
        )
      },
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Tempo decorrido',
      sortable: true,
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <Button asChild className="size-8" size="icon" variant="ghost">
          <Link href={dynamicRoutes.estudante(row.student.id)}>
            <Eye className="size-3.5" />
            <span className="sr-only">Visualizar</span>
          </Link>
        </Button>
      ),
      className: 'w-15',
      header: 'Ação',
      headerClassName: 'w-15',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredData,
    reportKey: 'tempo-integralizacao',
    title: 'Tempo de Integralização',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento do tempo de curso dos estudantes em relação ao limite máximo de integralização"
        title="Monitoramento de Tempo Integralização"
      />

      <FadeIn delay={50}>
        <ObservationCard>
          <p>
            Exibe todos os estudantes com seu progresso de tempo em relação ao{' '}
            <strong>limite máximo de integralização</strong> de cada curso. O limite máximo é o
            prazo final que o estudante tem para concluir o curso (ex: curso de 3 anos com limite de
            6 anos).
          </p>
          <p>
            Quanto mais próximo do limite, maior o risco de jubilamento. Considere ações de
            acompanhamento para estudantes nos níveis <strong>Atenção</strong> e{' '}
            <strong>Crítico</strong>.
          </p>
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatsCard
            description="Abaixo de 50% do limite"
            icon={Clock}
            title="Normal"
            value={stats.normal}
            variant="emerald"
          />
          <StatsCard
            description="Entre 50% e 75% do limite"
            icon={AlertTriangle}
            title="Atenção"
            value={stats.atencao}
            variant="amber"
          />
          <StatsCard
            description="Acima de 75% do limite"
            icon={Gauge}
            title="Crítico"
            value={stats.critico}
            variant="red"
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <FilterBar
          courseFilter={{ onChange: setCourseFilter, value: courseFilter }}
          customFilters={[
            {
              icon: Signal,
              label: 'Nível',
              onChange: setLevelFilter,
              options: [
                { label: 'Todos os níveis', value: 'all' },
                { label: 'Normal (Abaixo de 50%)', value: 'normal' },
                { label: 'Atenção (Entre 50% e 75%)', value: 'atencao' },
                { label: 'Crítico (Acima de 75%)', value: 'critico' },
              ],
              placeholder: 'Nível',
              value: levelFilter,
            },
          ]}
          hasActiveFilters={
            search !== '' ||
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            levelFilter !== 'all'
          }
          nameFilter={{ onChange: setSearch, value: search }}
          onClear={() => {
            setSearch('')
            setCourseFilter('all')
            setPeriodFilter('all')
            setLevelFilter('all')
          }}
          periodFilter={{ onChange: setPeriodFilter, value: periodFilter }}
        />
      </FadeIn>

      <FadeIn delay={200}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="tempo-integralizacao"
            loading={exportLoading}
            onExport={handleExport}
          />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredData}
          emptyMessage="Nenhum estudante encontrado."
          keyExtractor={(row) => `${row.student.id}-${row.vinculo?.id ?? 'fallback'}`}
          pageSize={PAGE_SIZE}
        />
      </FadeIn>
    </div>
  )
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDays(days: number): string {
  if (days <= 0) return '0 dias'
  if (days === 1) return '1 dia'
  if (days < 30) return `${days} dias`
  const months = Math.floor(days / 30)
  const remainingDays = days % 30
  if (months === 1 && remainingDays === 0) return '1 mês'
  if (remainingDays === 0) return `${months} meses`
  if (months === 1) return `1 mês e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
  return `${months} meses e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
}

function getCursoMap(cursos: Curso[]): Map<string, Curso> {
  return new Map(cursos.map((c) => [c.id, c]))
}
