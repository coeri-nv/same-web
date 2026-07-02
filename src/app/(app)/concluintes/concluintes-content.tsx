'use client'

import { Briefcase, FileText, GraduationCap, Sparkles, Trophy } from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Student, StudentEnrollment } from '@/types'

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
import { cn } from '@/lib/utils'

/**
 * Each row in the concluintes listing represents a single enrollment (vínculo)
 * where the situation is 'Concluinte'. A student with multiple concluinte
 * vínculos will appear multiple times in the list.
 */
interface ConcluinteVinculoRow {
  /** Unique key for this row (studentId + vinculoId) */
  rowKey: string
  /** Reference back to the parent student */
  student: Student
  /** The specific vínculo/enrollment this row represents */
  vinculo: StudentEnrollment
}

export function ConcluintesContent() {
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

  /** Flatten students into one row per concluinte vínculo, then filter */
  const filteredRows = useMemo(() => {
    const rows: ConcluinteVinculoRow[] = []

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []

      if (vinculos.length === 0) {
        // Student has no vínculos — show using deprecated fields if situation is Concluinte
        if (student.situacao !== 'Concluinte') continue

        if (
          (nameFilter &&
            !student.nome_estudante.toLowerCase().includes(nameFilter.toLowerCase())) ||
          (courseFilter !== 'all' && student.curso !== courseFilter) ||
          (periodFilter !== 'all' && student.periodo_entrada !== periodFilter) ||
          (tccFilter !== 'all' && student.tcc !== tccFilter) ||
          (estagioFilter !== 'all' && student.estagio !== estagioFilter) ||
          (atividadeFilter !== 'all' && student.atividade_complementar !== atividadeFilter)
        ) {
          continue
        }

        rows.push({
          rowKey: `${student.id}-fallback`,
          student,
          vinculo: {
            atividade_complementar: student.atividade_complementar,
            coordenacao: student.coordenacao,
            curso: student.curso,
            cursoId: student.cursoId,
            data_de_ingresso: student.data_de_ingresso,
            data_provavel_conclusao: student.data_provavel_conclusao,
            estagio: student.estagio,
            id: `${student.id}-fallback`,
            integralizacao_porcentagem_disciplinas: student.integralizacao_porcentagem_disciplinas,
            matriz_de_vinculo: student.matriz_de_vinculo,
            periodo_entrada: student.periodo_entrada,
            polo: student.polo,
            situacao: student.situacao,
            tcc: student.tcc,
            ultima_modificacao_status: student.ultima_modificacao_status,
          },
        })
        continue
      }

      for (const vinculo of vinculos) {
        // Only show vínculos with Concluinte status
        if (vinculo.situacao !== 'Concluinte') continue

        // Name filter applies to the student, not the vínculo
        if (
          nameFilter &&
          !student.nome_estudante.toLowerCase().includes(nameFilter.toLowerCase())
        ) {
          continue
        }

        // Course filter applies to the vínculo's course
        if (courseFilter !== 'all' && vinculo.curso !== courseFilter) {
          continue
        }

        // Period filter applies to the vínculo's period
        if (periodFilter !== 'all' && vinculo.periodo_entrada !== periodFilter) {
          continue
        }

        // TCC filter
        if (tccFilter !== 'all' && vinculo.tcc !== tccFilter) {
          continue
        }

        // Estágio filter
        if (estagioFilter !== 'all' && vinculo.estagio !== estagioFilter) {
          continue
        }

        // Atividade complementar filter
        if (atividadeFilter !== 'all' && vinculo.atividade_complementar !== atividadeFilter) {
          continue
        }

        rows.push({
          rowKey: `${student.id}-${vinculo.id}`,
          student,
          vinculo,
        })
      }
    }

    rows.sort((a, b) => a.student.nome_estudante.localeCompare(b.student.nome_estudante, 'pt-BR'))

    return rows
  }, [nameFilter, courseFilter, periodFilter, tccFilter, estagioFilter, atividadeFilter])

  // Compute filter options from vínculo-level data
  const filterOptions = useMemo(() => {
    const tccSet = new Set<string>()
    const estagioSet = new Set<string>()
    const atividadeSet = new Set<string>()

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []
      if (vinculos.length === 0) {
        if (student.situacao === 'Concluinte') {
          tccSet.add(student.tcc)
          estagioSet.add(student.estagio)
          atividadeSet.add(student.atividade_complementar)
        }
        continue
      }
      for (const v of vinculos) {
        if (v.situacao !== 'Concluinte') continue
        tccSet.add(v.tcc)
        estagioSet.add(v.estagio)
        atividadeSet.add(v.atividade_complementar)
      }
    }

    return {
      atividadeOptions: [...atividadeSet].map((v) => ({ label: v, value: v })),
      estagioOptions: [...estagioSet].map((v) => ({ label: v, value: v })),
      tccOptions: [...tccSet].map((v) => ({ label: v, value: v })),
    }
  }, [])

  // Stats based on filtered rows (counting vínculos, not students)
  const stats = useMemo(() => {
    const total = filteredRows.length
    const tccAprovado = filteredRows.filter((r) => r.vinculo.tcc === 'Aprovado').length
    const estagioConcluido = filteredRows.filter((r) => r.vinculo.estagio === 'Concluído').length
    const ativComplementarConcluido = filteredRows.filter(
      (r) => r.vinculo.atividade_complementar === 'Concluído',
    ).length
    const tudoFeito = filteredRows.filter(
      (r) =>
        r.vinculo.tcc === 'Aprovado' &&
        r.vinculo.estagio === 'Concluído' &&
        r.vinculo.atividade_complementar === 'Concluído',
    ).length

    return {
      ativComplementarConcluido,
      estagioConcluido,
      tccAprovado,
      total,
      tudoFeito,
    }
  }, [filteredRows])

  const columns: Column<ConcluinteVinculoRow>[] = [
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
      accessorKey: 'vinculo.curso',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">{row.vinculo.curso}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-45 truncate',
      exportAccessor: (row) => row.vinculo.curso,
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.vinculo.curso,
    },
    {
      accessorKey: 'vinculo.integralizacao_porcentagem_disciplinas',
      cell: (row) => (
        <IntegralizationBar value={row.vinculo.integralizacao_porcentagem_disciplinas} />
      ),
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.vinculo.integralizacao_porcentagem_disciplinas,
    },
    {
      accessorKey: 'vinculo.tcc',
      cell: (row) => (
        <Badge
          className={
            row.vinculo.tcc === 'Aprovado'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
          }
          variant="secondary"
        >
          {row.vinculo.tcc === 'Aprovado' ? '✓ Aprovado' : row.vinculo.tcc}
        </Badge>
      ),
      className: 'hidden sm:table-cell',
      header: 'TCC',
    },
    {
      accessorKey: 'vinculo.estagio',
      cell: (row) => (
        <Badge
          className={
            row.vinculo.estagio === 'Concluído'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
          }
          variant="secondary"
        >
          {row.vinculo.estagio === 'Concluído' ? '✓ Concluído' : row.vinculo.estagio}
        </Badge>
      ),
      className: 'hidden sm:table-cell',
      header: 'Estágio',
    },
    {
      accessorKey: 'vinculo.atividade_complementar',
      cell: (row) => (
        <Badge
          className={cn(
            'font-medium',
            row.vinculo.atividade_complementar === 'Concluído'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : row.vinculo.atividade_complementar === 'Em andamento'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
          )}
          variant="secondary"
        >
          {row.vinculo.atividade_complementar === 'Concluído'
            ? '✓ Concluído'
            : row.vinculo.atividade_complementar === 'Em andamento'
              ? 'Em andamento'
              : row.vinculo.atividade_complementar}
        </Badge>
      ),
      className: 'hidden lg:table-cell',
      header: 'Ativ. Complementar',
    },
    {
      accessorKey: 'vinculo.data_provavel_conclusao',
      cell: (row) => {
        const [y, m, d] = row.vinculo.data_provavel_conclusao.split('-').map(Number)
        const date = new Date(y, m - 1, d)
        return (
          <span className="text-muted-foreground text-xs">{date.toLocaleDateString('pt-BR')}</span>
        )
      },
      className: 'text-muted-foreground',
      exportAccessor: (row) => row.vinculo.data_provavel_conclusao,
      exportType: 'date',
      header: 'Conclusão Prevista',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredRows,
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
            description="vínculos concluintes"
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
            title="Estágio Concluído"
            value={stats.estagioConcluido}
            variant="blue"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Sparkles}
            title="Ativ. Complementar Concluída"
            value={stats.ativComplementarConcluido}
            variant="violet"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={GraduationCap}
            title="Com Tudo Feito"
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
              options: [{ label: 'Todos', value: 'all' }, ...filterOptions.tccOptions],
              placeholder: 'TCC',
              value: tccFilter,
            },
            {
              icon: Briefcase,
              label: 'Estágio',
              onChange: setEstagioFilter,
              options: [{ label: 'Todos', value: 'all' }, ...filterOptions.estagioOptions],
              placeholder: 'Estágio',
              value: estagioFilter,
            },
            {
              icon: Sparkles,
              label: 'Ativ. Complementar',
              onChange: setAtividadeFilter,
              options: [{ label: 'Todos', value: 'all' }, ...filterOptions.atividadeOptions],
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
          data={filteredRows}
          emptyMessage="Nenhum concluinte encontrado."
          keyExtractor={(row) => row.rowKey}
        />
      </FadeIn>
    </div>
  )
}
