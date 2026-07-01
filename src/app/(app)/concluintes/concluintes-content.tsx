'use client'

import { Briefcase, FileText, GraduationCap, Sparkles, Trophy } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Student } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { ObservationCard } from '@/components/observation-card'
import { Badge } from '@/components/ui/badge'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { students } from '@/lib/mocks/students'
import { cn, getStudentCourses, studentHasCourse } from '@/lib/utils'

export function ConcluintesContent() {
  const concluintes = useMemo(
    () =>
      students.filter(
        (s) => s.vinculos?.some((v) => v.situacao === 'Concluinte') || s.situacao === 'Concluinte',
      ),
    [],
  )

  const [nameFilter, setNameFilter] = useQueryState('nome', parseAsString.withDefault(''))
  const [courseFilter, setCourseFilter] = useQueryState('curso', parseAsString.withDefault('all'))
  const [periodFilter, setPeriodFilter] = useQueryState('periodo', parseAsString.withDefault('all'))
  const [tccFilter, setTccFilter] = useQueryState('tcc', parseAsString.withDefault('all'))
  const [estagioFilter, setEstagioFilter] = useQueryState(
    'estagio',
    parseAsString.withDefault('all'),
  )
  const [atividadeFilter, setAtividadeFilter] = useQueryState(
    'atividade',
    parseAsString.withDefault('all'),
  )

  const tccOptions = useMemo(() => {
    const values = [...new Set(concluintes.map((s) => s.tcc))]
    return values.map((v) => ({ label: v, value: v }))
  }, [concluintes])

  const estagioOptions = useMemo(() => {
    const values = [...new Set(concluintes.map((s) => s.estagio))]
    return values.map((v) => ({ label: v, value: v }))
  }, [concluintes])

  const atividadeOptions = useMemo(() => {
    const values = [...new Set(concluintes.map((s) => s.atividade_complementar))]
    return values.map((v) => ({ label: v, value: v }))
  }, [concluintes])

  const filteredStudents = useMemo(() => {
    return concluintes.filter((student) => {
      if (nameFilter && !student.nome_estudante.toLowerCase().includes(nameFilter.toLowerCase())) {
        return false
      }
      if (!studentHasCourse(student, courseFilter)) return false
      if (periodFilter !== 'all' && student.periodo_entrada !== periodFilter) return false
      if (tccFilter !== 'all' && student.tcc !== tccFilter) return false
      if (estagioFilter !== 'all' && student.estagio !== estagioFilter) return false
      if (atividadeFilter !== 'all' && student.atividade_complementar !== atividadeFilter)
        return false
      return true
    })
  }, [
    concluintes,
    nameFilter,
    courseFilter,
    periodFilter,
    tccFilter,
    estagioFilter,
    atividadeFilter,
  ])

  const stats = useMemo(() => {
    const total = filteredStudents.length
    const tccAprovado = filteredStudents.filter((s) => s.tcc === 'Aprovado').length
    const estagioConcluido = filteredStudents.filter((s) => s.estagio === 'Concluído').length
    const ativComplementarConcluido = filteredStudents.filter(
      (s) => s.atividade_complementar === 'Concluído',
    ).length
    const tudoFeito = filteredStudents.filter(
      (s) =>
        s.tcc === 'Aprovado' &&
        s.estagio === 'Concluído' &&
        s.atividade_complementar === 'Concluído',
    ).length

    return {
      ativComplementarConcluido,
      estagioConcluido,
      tccAprovado,
      total,
      tudoFeito,
    }
  }, [filteredStudents])

  const columns: Column<Student>[] = [
    {
      accessorKey: 'nome_estudante',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.nome_estudante}</p>
          <p className="text-muted-foreground text-[10px]">{row.matricula}</p>
        </div>
      ),
      exportAccessor: (row) => `${row.nome_estudante} (${row.matricula})`,
      header: 'Aluno',
      sortable: true,
    },
    {
      accessorKey: 'curso',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">{getStudentCourses(row)}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-45 truncate',
      exportAccessor: (row) => getStudentCourses(row),
      header: 'Cursos',
      sortable: true,
      sortValue: (row) => getStudentCourses(row),
    },
    {
      accessorKey: 'integralizacao_porcentagem_disciplinas',
      cell: (row) => <IntegralizationBar value={row.integralizacao_porcentagem_disciplinas} />,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
    },
    {
      accessorKey: 'tcc',
      cell: (row) => (
        <Badge
          className={
            row.tcc === 'Aprovado'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
          }
          variant="secondary"
        >
          {row.tcc === 'Aprovado' ? '✓ Aprovado' : row.tcc}
        </Badge>
      ),
      className: 'hidden sm:table-cell',
      header: 'TCC',
    },
    {
      accessorKey: 'estagio',
      cell: (row) => (
        <Badge
          className={
            row.estagio === 'Concluído'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
          }
          variant="secondary"
        >
          {row.estagio === 'Concluído' ? '✓ Concluído' : row.estagio}
        </Badge>
      ),
      className: 'hidden sm:table-cell',
      header: 'Estágio',
    },
    {
      accessorKey: 'atividade_complementar',
      cell: (row) => (
        <Badge
          className={cn(
            'font-medium',
            row.atividade_complementar === 'Concluído'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : row.atividade_complementar === 'Em andamento'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
          )}
          variant="secondary"
        >
          {row.atividade_complementar === 'Concluído'
            ? '✓ Concluído'
            : row.atividade_complementar === 'Em andamento'
              ? 'Em andamento'
              : row.atividade_complementar}
        </Badge>
      ),
      className: 'hidden lg:table-cell',
      header: 'Ativ. Complementar',
    },
    {
      accessorKey: 'data_provavel_conclusao',
      className: 'text-muted-foreground',
      exportType: 'date',
      header: 'Conclusão Prevista',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredStudents,
    reportKey: 'concluintes',
    title: 'Concluintes',
  })

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento de estudantes em fase de conclusão"
        title="Concluintes"
      />

      <FadeIn delay={50}>
        <ObservationCard>
          <p>
            Lista os estudantes <strong>cursando</strong> que estão no{' '}
            <strong>último período do curso</strong>, em <strong>fase de conclusão</strong>.
          </p>
          <p>
            Essa relação auxilia a coordenação no acompanhamento dos estudantes que estão próximos
            da conclusão do curso, permitindo verificar pendências acadêmicas e apoiar a finalização
            do curso.
          </p>
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatsCard
            description="estudantes"
            icon={GraduationCap}
            title="Total de Concluintes"
            value={stats.total}
            variant="blue"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Trophy}
            title="TCC Aprovado"
            value={stats.tccAprovado}
            variant="amber"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Briefcase}
            title="Concluintes de Estágio"
            value={stats.estagioConcluido}
            variant="blue"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Sparkles}
            title="Concluintes de Ativ. Complementar"
            value={stats.ativComplementarConcluido}
            variant="violet"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={GraduationCap}
            title="Concluintes com Tudo Feito"
            value={stats.tudoFeito}
            variant="emerald"
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <FilterBar
          courseFilter={{ onChange: setCourseFilter, value: courseFilter }}
          customFilters={[
            {
              icon: FileText,
              label: 'TCC',
              onChange: setTccFilter,
              options: [{ label: 'Todos', value: 'all' }, ...tccOptions],
              placeholder: 'TCC',
              value: tccFilter,
            },
            {
              icon: Briefcase,
              label: 'Estágio',
              onChange: setEstagioFilter,
              options: [{ label: 'Todos', value: 'all' }, ...estagioOptions],
              placeholder: 'Estágio',
              value: estagioFilter,
            },
            {
              icon: Sparkles,
              label: 'Ativ. Complementar',
              onChange: setAtividadeFilter,
              options: [{ label: 'Todos', value: 'all' }, ...atividadeOptions],
              placeholder: 'Ativ. Complementar',
              value: atividadeFilter,
            },
          ]}
          hasActiveFilters={
            nameFilter !== '' ||
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            tccFilter !== 'all' ||
            estagioFilter !== 'all' ||
            atividadeFilter !== 'all'
          }
          nameFilter={{ onChange: setNameFilter, value: nameFilter }}
          onClear={() => {
            setNameFilter('')
            setCourseFilter('all')
            setPeriodFilter('all')
            setTccFilter('all')
            setEstagioFilter('all')
            setAtividadeFilter('all')
          }}
          periodFilter={{ onChange: setPeriodFilter, value: periodFilter }}
        />
      </FadeIn>

      <FadeIn delay={200}>
        <div className="flex items-center justify-end">
          <ExportButton fileName="concluintes" loading={exportLoading} onExport={handleExport} />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredStudents}
          emptyMessage="Nenhum concluinte encontrado."
          keyExtractor={(row) => row.id}
        />
      </FadeIn>
    </div>
  )
}
