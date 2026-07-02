'use client'

import { AlertTriangle, CalendarClock, Clock, Eye } from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Curso, Student, StudentEnrollment } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { ObservationCard } from '@/components/observation-card'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { dynamicRoutes } from '@/config/routes'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cursos as cursosMock } from '@/lib/mocks/courses'
import { students } from '@/lib/mocks/students'
import { getStudentCourses, studentHasCourse } from '@/lib/utils'

const MIN_INTEGRALIZATION = 50
const PAGE_SIZE = 10

interface PrazoRiscoInfo {
  course: Curso
  courseEndDate: Date
  daysOverdue: number
  periodoEntrada: string
  student: Student
  vinculo?: StudentEnrollment
}

export function RiscoPrazoContent() {
  const [search, setSearch] = useQueryState('nome', parseAsString.withDefault(''))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))

  const cursoMap = useMemo(() => getCursoMap(cursosMock), [])

  const riscoData = useMemo(() => {
    const now = new Date()
    const result: PrazoRiscoInfo[] = []

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []

      if (vinculos.length === 0) {
        // Fallback: use deprecated top-level fields
        const course = cursoMap.get(student.cursoId)
        if (!course) continue

        const ingressDate = new Date(student.data_de_ingresso)

        const courseEndDate = new Date(ingressDate)
        courseEndDate.setMonth(courseEndDate.getMonth() + course.duracao_meses)

        if (
          now > courseEndDate &&
          student.integralizacao_porcentagem_disciplinas < MIN_INTEGRALIZATION
        ) {
          const daysOverdue = Math.round(
            (now.getTime() - courseEndDate.getTime()) / (1000 * 60 * 60 * 24),
          )
          result.push({
            course,
            courseEndDate,
            daysOverdue,
            periodoEntrada: student.periodo_entrada,
            student,
          })
        }
        continue
      }

      for (const vinculo of vinculos) {
        const course = cursoMap.get(vinculo.cursoId)
        if (!course) continue

        const ingressDate = new Date(vinculo.data_de_ingresso)

        const courseEndDate = new Date(ingressDate)
        courseEndDate.setMonth(courseEndDate.getMonth() + course.duracao_meses)

        if (
          now > courseEndDate &&
          vinculo.integralizacao_porcentagem_disciplinas < MIN_INTEGRALIZATION
        ) {
          const daysOverdue = Math.round(
            (now.getTime() - courseEndDate.getTime()) / (1000 * 60 * 60 * 24),
          )
          result.push({
            course,
            courseEndDate,
            daysOverdue,
            periodoEntrada: vinculo.periodo_entrada,
            student,
            vinculo,
          })
        }
      }
    }

    // Sort by most overdue first
    result.sort((a, b) => b.daysOverdue - a.daysOverdue)

    return result
  }, [cursoMap])

  const filteredData = useMemo(() => {
    return riscoData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (!studentHasCourse(info.student, courseFilter)) return false
      if (periodFilter !== 'all' && info.periodoEntrada !== periodFilter) return false
      return true
    })
  }, [riscoData, search, courseFilter, periodFilter])

  // Stats based on filtered data
  const stats = useMemo(() => {
    const data = filteredData
    return {
      avgIntegralization:
        data.length > 0
          ? (
              data.reduce(
                (acc, s) =>
                  acc +
                  (s.vinculo?.integralizacao_porcentagem_disciplinas ??
                    s.student.integralizacao_porcentagem_disciplinas),
                0,
              ) / data.length
            ).toFixed(1)
          : '0',
      total: data.length,
    }
  }, [filteredData])

  const columns: Column<PrazoRiscoInfo>[] = [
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
      accessorKey: 'courseEndDate',
      cell: (row) => formatDate(row.courseEndDate),
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => formatDate(row.courseEndDate),
      header: 'Fim do Prazo Normal',
    },
    {
      accessorKey: 'daysOverdue',
      cell: (row) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
          <CalendarClock className="size-3" />
          Há {formatDays(row.daysOverdue)}
        </span>
      ),
      exportAccessor: (row) => `Há ${formatDays(row.daysOverdue)}`,
      header: 'Tempo Excedido',
      sortable: true,
    },
    {
      accessorKey: 'integralizacao',
      cell: (row) => (
        <IntegralizationBar
          value={
            row.vinculo?.integralizacao_porcentagem_disciplinas ??
            row.student.integralizacao_porcentagem_disciplinas
          }
        />
      ),
      exportAccessor: (row) =>
        row.vinculo?.integralizacao_porcentagem_disciplinas ??
        row.student.integralizacao_porcentagem_disciplinas,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) =>
        row.vinculo?.integralizacao_porcentagem_disciplinas ??
        row.student.integralizacao_porcentagem_disciplinas,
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
    reportKey: 'risco-de-prazo',
    title: 'Risco de Prazo',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        description="Estudantes que excederam o prazo normal do curso com menos de 50% de integralização"
        title="Risco de Ultrapassar o Prazo Máximo de Integralização"
      />

      <FadeIn delay={50}>
        <ObservationCard>
          <p>
            Lista os estudantes <strong>cursando</strong> que já ultrapassaram o{' '}
            <strong>prazo normal de conclusão</strong> do curso e possuem menos de{' '}
            <strong>50% de integralização</strong> das disciplinas.
          </p>
          <p>
            Esses estudantes estão em risco de não conseguirem concluir o curso dentro do limite
            máximo, sendo candidatos a jubilamento. Recomenda-se acompanhamento prioritário pela
            coordenação.
          </p>
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatsCard
            description="estudantes com prazo excedido"
            icon={AlertTriangle}
            title="Total em Risco"
            value={stats.total}
            variant="amber"
          />
          <StatsCard
            description="média de integralização"
            icon={Clock}
            title="Média de Integralização"
            value={`${stats.avgIntegralization}%`}
            variant="red"
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <FilterBar
          courseFilter={{ onChange: setCourseFilter, value: courseFilter }}
          hasActiveFilters={search !== '' || courseFilter !== 'all' || periodFilter !== 'all'}
          nameFilter={{ onChange: setSearch, value: search }}
          onClear={() => {
            setSearch('')
            setCourseFilter('all')
            setPeriodFilter('all')
          }}
          periodFilter={{ onChange: setPeriodFilter, value: periodFilter }}
        />
      </FadeIn>

      <FadeIn delay={200}>
        <div className="flex items-center justify-end">
          <ExportButton fileName="risco-de-prazo" loading={exportLoading} onExport={handleExport} />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredData}
          emptyMessage="Nenhum estudante em risco encontrado."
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
