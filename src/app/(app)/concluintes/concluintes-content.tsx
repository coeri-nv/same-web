'use client'

import { Briefcase, Eye, FileText, GraduationCap, Sparkles, Trophy } from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { StudentVinculoRow } from '@/lib/utils'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { ObservationCard } from '@/components/observation-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { students } from '@/lib/mocks/students'
import { cn, flattenStudentVinculos } from '@/lib/utils'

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

  /** Flatten all vínculos, then filter to Concluinte status + user filters */
  const filteredRows = useMemo(() => {
    return flattenStudentVinculos(students)
      .filter((row) => {
        if (row.vinculo.situacao !== 'Concluinte') return false

        if (
          nameFilter &&
          !row.student.nome_estudante.toLowerCase().includes(nameFilter.toLowerCase())
        ) {
          return false
        }
        if (courseFilter !== 'all' && row.vinculo.curso !== courseFilter) return false
        if (periodFilter !== 'all' && row.vinculo.periodo_entrada !== periodFilter) return false
        if (tccFilter !== 'all' && row.vinculo.tcc !== tccFilter) return false
        if (estagioFilter !== 'all' && row.vinculo.estagio !== estagioFilter) return false
        if (atividadeFilter !== 'all' && row.vinculo.atividade_complementar !== atividadeFilter)
          return false

        return true
      })
      .sort((a, b) => a.student.nome_estudante.localeCompare(b.student.nome_estudante, 'pt-BR'))
  }, [nameFilter, courseFilter, periodFilter, tccFilter, estagioFilter, atividadeFilter])

  // Compute filter options from vínculo-level data
  const filterOptions = useMemo(() => {
    const tccSet = new Set<string>()
    const estagioSet = new Set<string>()
    const atividadeSet = new Set<string>()
    const periodSet = new Set<string>()

    for (const row of flattenStudentVinculos(students)) {
      if (row.vinculo.situacao !== 'Concluinte') continue
      tccSet.add(row.vinculo.tcc)
      estagioSet.add(row.vinculo.estagio)
      atividadeSet.add(row.vinculo.atividade_complementar)
      periodSet.add(row.vinculo.periodo_entrada)
    }

    return {
      atividadeOptions: [...atividadeSet].map((v) => ({ label: v, value: v })),
      estagioOptions: [...estagioSet].map((v) => ({ label: v, value: v })),
      periodOptions: [...periodSet]
        .sort((a, b) => b.localeCompare(a))
        .map((p) => ({ label: p, value: p })),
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

  const columns: Column<StudentVinculoRow>[] = [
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
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild className="size-8" size="icon" variant="ghost">
                <Link href={dynamicRoutes.estudante(row.student.id)}>
                  <Eye className="size-3.5" />
                  <span className="sr-only">Visualizar perfil do estudante</span>
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Visualizar perfil do estudante</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ),
      className: 'w-15',
      header: 'Ação',
      headerClassName: 'w-15',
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
            tooltip="Quantidade de vínculos em fase de conclusão"
            value={stats.total}
            variant="blue"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Trophy}
            title="TCC Aprovado"
            tooltip="Concluintes com TCC aprovado"
            value={stats.tccAprovado}
            variant="amber"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Briefcase}
            title="Estágio Concluído"
            tooltip="Concluintes com estágio concluído"
            value={stats.estagioConcluido}
            variant="blue"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={Sparkles}
            title="Ativ. Complementar Concluída"
            tooltip="Concluintes com atividades complementares concluídas"
            value={stats.ativComplementarConcluido}
            variant="violet"
          />
          <StatsCard
            description={`de ${stats.total} concluintes`}
            icon={GraduationCap}
            title="Com Tudo Feito"
            tooltip="Concluintes com TCC, estágio e atividades complementares concluídos"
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
          periodFilter={{
            onChange: setPeriodFilter,
            options: filterOptions.periodOptions,
            value: periodFilter,
          }}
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
