'use client'

import { Briefcase, Eye, FileText, GraduationCap, Sparkles, Trophy, UserCheck } from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { StudentVinculoRow } from '@/lib/utils'
import type { ApiEstudanteDTO as Student } from '@/types/api'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { ObservationCard } from '@/components/observation-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { cn, flattenStudentVinculos, formatNumber } from '@/lib/utils'

interface ConcluintesContentProps {
  fetchError?: boolean
  students: Student[]
}

export function ConcluintesContent({
  fetchError,
  students: initialStudents,
}: ConcluintesContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
    students,
  } = useApiStudents({ initialError: fetchError, initialStudents })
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
  const [situacaoFilter, setSituacaoFilter] = useQueryState(
    'situacao',
    parseAsString.withDefault('all'),
  )

  /**
   * Pre-computed list of all "concluinte" rows (students in their last period).
   * Used for filter options derivation.
   */
  const allConcluintes = useMemo(
    () => flattenStudentVinculos(students).filter(isUltimoPeriodo),
    [students],
  )

  /** Flatten all matrículas, then keep only students in their last period + apply user filters */
  const filteredRows = useMemo(() => {
    return allConcluintes
      .filter((row) => {
        if (nameFilter && !row.student.nome.toLowerCase().includes(nameFilter.toLowerCase())) {
          return false
        }
        if (courseFilter !== 'all' && row.vinculo.curso.nome !== courseFilter) return false
        if (periodFilter !== 'all' && row.vinculo.periodoEntrada !== periodFilter) return false
        if (tccFilter !== 'all' && String(row.vinculo.tcc) !== tccFilter) return false
        if (estagioFilter !== 'all' && String(row.vinculo.estagio) !== estagioFilter) return false
        if (
          atividadeFilter !== 'all' &&
          String(row.vinculo.atividadeComplementar) !== atividadeFilter
        )
          return false
        if (situacaoFilter !== 'all' && row.vinculo.situacao !== situacaoFilter) return false

        return true
      })
      .sort((a, b) => a.student.nome.localeCompare(b.student.nome, 'pt-BR'))
  }, [
    allConcluintes,
    nameFilter,
    courseFilter,
    periodFilter,
    tccFilter,
    estagioFilter,
    atividadeFilter,
    situacaoFilter,
  ])

  // Compute filter options from the "concluinte" rows only
  const filterOptions = useMemo(() => {
    const tccSet = new Set<string>()
    const estagioSet = new Set<string>()
    const atividadeSet = new Set<string>()
    const situacaoSet = new Set<string>()
    const periodSet = new Set<string>()
    const courseSet = new Set<string>()

    for (const row of allConcluintes) {
      tccSet.add(String(row.vinculo.tcc))
      estagioSet.add(String(row.vinculo.estagio))
      atividadeSet.add(String(row.vinculo.atividadeComplementar))
      situacaoSet.add(row.vinculo.situacao)
      periodSet.add(row.vinculo.periodoEntrada)
      courseSet.add(row.vinculo.curso.nome)
    }

    return {
      atividadeOptions: [...atividadeSet].map((v) => ({ label: v, value: v })),
      courseOptions: [...courseSet]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((c) => ({ label: c, value: c })),
      estagioOptions: [...estagioSet].map((v) => ({ label: v, value: v })),
      periodOptions: [...periodSet]
        .sort((a, b) => b.localeCompare(a))
        .map((p) => ({ label: p, value: p })),
      situacaoOptions: [...situacaoSet]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((s) => ({ label: s, value: s })),
      tccOptions: [...tccSet].map((v) => ({ label: v, value: v })),
    }
  }, [allConcluintes])

  // Stats based on filtered rows (counting matrículas, not students)
  const stats = useMemo(() => {
    const total = filteredRows.length
    const tccAprovado = filteredRows.filter((r) => r.vinculo.tcc === true).length
    const estagioConcluido = filteredRows.filter((r) => r.vinculo.estagio === true).length
    const ativComplementarConcluido = filteredRows.filter(
      (r) => r.vinculo.atividadeComplementar === true,
    ).length
    const tudoFeito = filteredRows.filter(
      (r) =>
        r.vinculo.tcc === true &&
        r.vinculo.estagio === true &&
        r.vinculo.atividadeComplementar === true,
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
      accessorKey: 'student.nome',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.student.nome}</p>
          <p className="text-muted-foreground text-[10px]">{row.vinculo.codigoMatricula}</p>
        </div>
      ),
      exportAccessor: (row) => `${row.student.nome} (${row.vinculo.codigoMatricula})`,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome,
      tooltip: 'Nome do estudante concluinte e código da matrícula',
    },
    {
      accessorKey: 'vinculo.curso.nome',
      cell: (row) => (
        <span className="text-muted-foreground truncate text-xs">{row.vinculo.curso.nome}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-45 truncate',
      exportAccessor: (row) => row.vinculo.curso.nome,
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.vinculo.curso.nome,
      tooltip: 'Curso ao qual o estudante está vinculado',
    },
    {
      accessorKey: 'vinculo.situacao',
      cell: (row) => <SituationBadge situacao={row.vinculo.situacao} />,
      exportAccessor: (row) => row.vinculo.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.vinculo.situacao,
      tooltip: 'Situação atual da matrícula (Em curso, Trancado, Integralizado, etc.)',
    },
    {
      accessorKey: 'vinculo.integralizacaoPorcentagemDisciplinas',
      cell: (row) => (
        <IntegralizationBar value={row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0} />
      ),
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0,
      tooltip: 'Percentual de disciplinas integralizadas pelo estudante',
    },
    {
      accessorKey: 'vinculo.tcc',
      cell: (row) => (
        <Badge
          className={
            row.vinculo.tcc === true
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
          }
          variant="secondary"
        >
          {row.vinculo.tcc === true ? '✓ Concluído' : 'Pendente'}
        </Badge>
      ),
      className: 'hidden sm:table-cell',
      header: 'TCC',
      tooltip: 'Situação do Trabalho de Conclusão de Curso (Concluído ou Pendente)',
    },
    {
      accessorKey: 'vinculo.estagio',
      cell: (row) => (
        <Badge
          className={
            row.vinculo.estagio === true
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
          }
          variant="secondary"
        >
          {row.vinculo.estagio === true ? '✓ Concluído' : 'Pendente'}
        </Badge>
      ),
      className: 'hidden sm:table-cell',
      header: 'Estágio',
      tooltip: 'Situação do estágio obrigatório (Concluído ou Pendente)',
    },
    {
      accessorKey: 'vinculo.atividadeComplementar',
      cell: (row) => (
        <Badge
          className={cn(
            'font-medium',
            row.vinculo.atividadeComplementar === true
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
          )}
          variant="secondary"
        >
          {row.vinculo.atividadeComplementar === true ? '✓ Concluído' : 'Pendente'}
        </Badge>
      ),
      className: 'hidden lg:table-cell',
      header: 'Ativ. Complementar',
      tooltip: 'Situação das atividades complementares (Concluído ou Pendente)',
    },
    {
      accessorKey: 'vinculo.dataProvavelConclusao',
      cell: (row) => {
        if (!row.vinculo.dataProvavelConclusao) {
          return <span className="text-muted-foreground text-xs">—</span>
        }
        const [y, m, d] = row.vinculo.dataProvavelConclusao.split('-').map(Number)
        const date = new Date(y, m - 1, d)
        return (
          <span className="text-muted-foreground text-xs">{date.toLocaleDateString('pt-BR')}</span>
        )
      },
      className: 'text-muted-foreground',
      exportAccessor: (row) => row.vinculo.dataProvavelConclusao,
      exportType: 'date',
      header: 'Conclusão Prevista',
      tooltip: 'Data prevista para conclusão do curso',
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
      tooltip: 'Visualizar perfil completo do estudante',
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

      {/* Error banner with structured details */}
      {error && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      <FadeIn delay={50}>
        <ObservationCard>
          <p>
            Lista os estudantes que estão no <strong>último período do curso</strong>, em{' '}
            <strong>fase de conclusão</strong>, independente da situação da matrícula.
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
            description={`de ${formatNumber(stats.total)} concluintes`}
            icon={Trophy}
            title="TCC Aprovado"
            tooltip="Concluintes com TCC aprovado"
            value={stats.tccAprovado}
            variant="amber"
          />
          <StatsCard
            description={`de ${formatNumber(stats.total)} concluintes`}
            icon={Briefcase}
            title="Estágio Concluído"
            tooltip="Concluintes com estágio concluído"
            value={stats.estagioConcluido}
            variant="blue"
          />
          <StatsCard
            description={`de ${formatNumber(stats.total)} concluintes`}
            icon={Sparkles}
            title="Ativ. Complementar Concluída"
            tooltip="Concluintes com atividades complementares concluídas"
            value={stats.ativComplementarConcluido}
            variant="violet"
          />
          <StatsCard
            description={`de ${formatNumber(stats.total)} concluintes`}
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
          courseFilter={{
            onChange: setCourseFilter,
            options: filterOptions.courseOptions,
            value: courseFilter,
          }}
          customFilters={[
            {
              icon: UserCheck,
              label: 'Situação',
              onChange: setSituacaoFilter,
              options: [
                { label: 'Todas as situações', value: 'all' },
                ...filterOptions.situacaoOptions,
              ],
              placeholder: 'Situação',
              value: situacaoFilter,
            },
            {
              icon: FileText,
              label: 'TCC',
              onChange: setTccFilter,
              options: [
                { label: 'Todos', value: 'all' },
                { label: '✓ Concluído', value: 'true' },
                { label: 'Pendente', value: 'false' },
              ],
              placeholder: 'TCC',
              value: tccFilter,
            },
            {
              icon: Briefcase,
              label: 'Estágio',
              onChange: setEstagioFilter,
              options: [
                { label: 'Todos', value: 'all' },
                { label: '✓ Concluído', value: 'true' },
                { label: 'Pendente', value: 'false' },
              ],
              placeholder: 'Estágio',
              value: estagioFilter,
            },
            {
              icon: Sparkles,
              label: 'Ativ. Complementar',
              onChange: setAtividadeFilter,
              options: [
                { label: 'Todos', value: 'all' },
                { label: '✓ Concluído', value: 'true' },
                { label: 'Pendente', value: 'false' },
              ],
              placeholder: 'Ativ. Complementar',
              value: atividadeFilter,
            },
          ]}
          hasActiveFilters={
            nameFilter !== '' ||
            courseFilter !== 'all' ||
            periodFilter !== 'all' ||
            situacaoFilter !== 'all' ||
            tccFilter !== 'all' ||
            estagioFilter !== 'all' ||
            atividadeFilter !== 'all'
          }
          nameFilter={{ onChange: setNameFilter, value: nameFilter }}
          onClear={() => {
            setNameFilter('')
            setCourseFilter('all')
            setPeriodFilter('all')
            setSituacaoFilter('all')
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
          <ExportButton
            fileName="concluintes"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={refetch}
            refreshing={refetching}
          />
        </div>
      </FadeIn>

      <FadeIn delay={220}>
        <DataTable
          columns={columns}
          data={filteredRows}
          emptyMessage={
            students.length === 0
              ? 'Nenhum concluinte encontrado.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => row.rowKey}
        />
      </FadeIn>
    </div>
  )
}

/**
 * A student is considered "concluinte" when their current period (periodoAtual)
 * is at or beyond the normal completion period (prazoIntegralizacaoSemestres)
 * of their course — i.e., they are in their final semester.
 */
function isUltimoPeriodo(row: StudentVinculoRow): boolean {
  return row.vinculo.periodoAtual >= row.vinculo.curso.prazoIntegralizacaoSemestres
}
