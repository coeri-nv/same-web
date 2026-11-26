'use client'

import {
  Briefcase,
  FileText,
  GraduationCap,
  Percent,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { FiltroCascataCampo } from '@/lib/cascata'
import type { StudentVinculoRow } from '@/lib/utils'
import type { ApiEstudanteDTO as Student } from '@/types/api'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { ObservationCard } from '@/components/observation-card'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { StatusBadge } from '@/components/ui/status-badge'
import { ViewStudentButton } from '@/components/ui/view-student-button'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { ORDENACAO_PERIODO_DESC, useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { flattenStudentVinculos, formatNumber, isStatusConcluido } from '@/lib/utils'

interface ConcluintesContentProps {
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
  students: Student[]
}

export function ConcluintesContent({
  initialError,
  students: initialStudents,
}: ConcluintesContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
    students,
  } = useApiStudents({ initialError, initialStudents })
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
  const [integralizacaoFilter, setIntegralizacaoFilter] = useQueryState(
    'integralizacao',
    parseAsString.withDefault('all'),
  )

  /**
   * Pre-computed list of all "concluinte" rows (75%+ integralização or last period).
   * Used for filter options derivation.
   */
  const allConcluintes = useMemo(
    () => flattenStudentVinculos(students).filter(isConcluinte),
    [students],
  )

  /** Flatten all matrículas, then keep only concluintes + apply user filters */
  const filteredRows = useMemo(() => {
    return allConcluintes
      .filter((row) => {
        if (nameFilter && !row.student.nome.toLowerCase().includes(nameFilter.toLowerCase())) {
          return false
        }
        if (courseFilter !== 'all' && row.vinculo.curso.nome !== courseFilter) return false
        if (periodFilter !== 'all' && row.vinculo.periodoEntrada !== periodFilter) return false
        if (tccFilter !== 'all' && row.vinculo.tcc !== tccFilter) return false
        if (estagioFilter !== 'all' && row.vinculo.estagio !== estagioFilter) return false
        if (atividadeFilter !== 'all' && row.vinculo.atividadeComplementar !== atividadeFilter)
          return false
        if (situacaoFilter !== 'all' && row.vinculo.situacao !== situacaoFilter) return false
        if (integralizacaoFilter !== 'all') {
          const pct = row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0
          if (pct < Number(integralizacaoFilter)) return false
        }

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
    integralizacaoFilter,
  ])

  // Filtros em cascata: o curso é o filtro-mestre (lista completa, nunca
  // sanitizado); período, situação, TCC, estágio e atividades mostram apenas
  // valores que coexistem com a combinação atual, evitando combinações vazias.
  // A integralização é um limiar (>=) com opções fixas: participa apenas como
  // restrição dos demais campos e nunca é sanitizada (não há setter).
  const campos = useMemo<Array<FiltroCascataCampo<StudentVinculoRow>>>(
    () => [
      { getValue: (row) => row.vinculo.curso.nome, key: 'curso' },
      { getValue: (row) => row.vinculo.periodoEntrada, key: 'periodo' },
      { getValue: (row) => row.vinculo.situacao, key: 'situacao' },
      { getValue: (row) => row.vinculo.tcc, key: 'tcc' },
      { getValue: (row) => row.vinculo.estagio, key: 'estagio' },
      { getValue: (row) => row.vinculo.atividadeComplementar, key: 'atividade' },
      {
        getValue: () => null,
        key: 'integralizacao',
        matches: (row, valor) =>
          (row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0) >= Number(valor),
      },
    ],
    [],
  )

  const filtros = useMemo(
    () => ({
      atividade: atividadeFilter,
      curso: courseFilter,
      estagio: estagioFilter,
      integralizacao: integralizacaoFilter,
      periodo: periodFilter,
      situacao: situacaoFilter,
      tcc: tccFilter,
    }),
    [
      atividadeFilter,
      courseFilter,
      estagioFilter,
      integralizacaoFilter,
      periodFilter,
      situacaoFilter,
      tccFilter,
    ],
  )

  const setters = useMemo(
    () => ({
      atividade: setAtividadeFilter,
      curso: setCourseFilter,
      estagio: setEstagioFilter,
      periodo: setPeriodFilter,
      situacao: setSituacaoFilter,
      tcc: setTccFilter,
    }),
    [
      setAtividadeFilter,
      setCourseFilter,
      setEstagioFilter,
      setPeriodFilter,
      setSituacaoFilter,
      setTccFilter,
    ],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: allConcluintes,
    setters,
  })

  // Opções do filtro-mestre curso (lista completa, derivada dos vínculos concluintes)
  const courseOptions = useMemo(() => {
    const courseSet = new Set(allConcluintes.map((row) => row.vinculo.curso.nome))
    return [...courseSet]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((c) => ({ label: c, value: c }))
  }, [allConcluintes])

  // Stats based on filtered rows (counting matrículas, not students)
  const stats = useMemo(() => {
    const total = filteredRows.length
    const tccAprovado = filteredRows.filter((r) => isStatusConcluido(r.vinculo.tcc)).length
    const estagioConcluido = filteredRows.filter((r) => isStatusConcluido(r.vinculo.estagio)).length
    const ativComplementarConcluido = filteredRows.filter((r) =>
      isStatusConcluido(r.vinculo.atividadeComplementar),
    ).length
    const tudoFeito = filteredRows.filter(
      (r) =>
        isStatusConcluido(r.vinculo.tcc) &&
        isStatusConcluido(r.vinculo.estagio) &&
        isStatusConcluido(r.vinculo.atividadeComplementar),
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
      cell: (row) => <span className="text-xs font-medium">{row.student.nome}</span>,
      exportAccessor: (row) => row.student.nome,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome,
      tooltip: 'Nome do estudante',
    },
    {
      accessorKey: 'vinculo.codigoMatricula',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.vinculo.codigoMatricula}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.vinculo.codigoMatricula,
      header: 'Matrícula',
      sortable: true,
      sortValue: (row) => row.vinculo.codigoMatricula,
      tooltip: 'Código da matrícula do estudante',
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
      exportAccessor: (row) => row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0,
      tooltip: 'Percentual de disciplinas integralizadas pelo estudante',
    },
    {
      accessorKey: 'vinculo.tcc',
      cell: (row) => <StatusBadge value={row.vinculo.tcc} />,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.vinculo.tcc ?? '',
      header: 'TCC',
      tooltip: 'Situação do Trabalho de Conclusão de Curso, conforme informada na importação',
    },
    {
      accessorKey: 'vinculo.estagio',
      cell: (row) => <StatusBadge value={row.vinculo.estagio} />,
      className: 'hidden sm:table-cell',
      exportAccessor: (row) => row.vinculo.estagio ?? '',
      header: 'Estágio',
      tooltip: 'Situação do estágio obrigatório, conforme informada na importação',
    },
    {
      accessorKey: 'vinculo.atividadeComplementar',
      cell: (row) => <StatusBadge value={row.vinculo.atividadeComplementar} />,
      className: 'hidden lg:table-cell',
      exportAccessor: (row) => row.vinculo.atividadeComplementar ?? '',
      header: 'Ativ. Complementar',
      tooltip: 'Situação das atividades complementares, conforme informada na importação',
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
      cell: (row) => <ViewStudentButton matriculaId={row.vinculo.id} studentId={row.student.id} />,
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
            Lista os estudantes em <strong>fase de conclusão</strong>, independente da situação da
            matrícula: quem já integralizou <strong>75% ou mais</strong> das disciplinas ou quem
            está no <strong>último período do curso</strong>.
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
            title="TCC Concluído"
            tooltip="Concluintes com TCC concluído/aprovado/dispensado (texto informado na importação)"
            value={stats.tccAprovado}
            variant="amber"
          />
          <StatsCard
            description={`de ${formatNumber(stats.total)} concluintes`}
            icon={Briefcase}
            title="Estágio Concluído"
            tooltip="Concluintes com estágio concluído/aprovado/dispensado (texto informado na importação)"
            value={stats.estagioConcluido}
            variant="blue"
          />
          <StatsCard
            description={`de ${formatNumber(stats.total)} concluintes`}
            icon={Sparkles}
            title="Ativ. Complementar Concluída"
            tooltip="Concluintes com atividades complementares concluídas/aprovadas/dispensadas (texto informado na importação)"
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
            options: courseOptions,
            value: courseFilter,
          }}
          customFilters={[
            {
              icon: Percent,
              label: 'Integralização',
              onChange: setIntegralizacaoFilter,
              options: [
                { label: 'Todas as faixas', value: 'all' },
                { label: '≥ 75% de integralização', value: '75' },
                { label: '≥ 80% de integralização', value: '80' },
                { label: '≥ 85% de integralização', value: '85' },
                { label: '≥ 90% de integralização', value: '90' },
                { label: '≥ 95% de integralização', value: '95' },
                { label: '≥ 100% de integralização', value: '100' },
              ],
              placeholder: 'Faixa de integralização',
              value: integralizacaoFilter,
            },
            {
              icon: UserCheck,
              label: 'Situação',
              onChange: setSituacaoFilter,
              options: [{ label: 'Todas as situações', value: 'all' }, ...opcoesCascata.situacao],
              placeholder: 'Situação',
              value: situacaoFilter,
            },
            {
              icon: FileText,
              label: 'TCC',
              onChange: setTccFilter,
              options: [
                { label: 'Todos', value: 'all' },
                ...opcoesCascata.tcc.map((opt) => ({
                  label: opt.value,
                  value: opt.value,
                })),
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
                ...opcoesCascata.estagio.map((opt) => ({
                  label: opt.value,
                  value: opt.value,
                })),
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
                ...opcoesCascata.atividade.map((opt) => ({
                  label: opt.value,
                  value: opt.value,
                })),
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
            atividadeFilter !== 'all' ||
            integralizacaoFilter !== 'all'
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
            setIntegralizacaoFilter('all')
          }}
          periodFilter={{
            onChange: setPeriodFilter,
            options: opcoesCascata.periodo,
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

/** Integralização mínima (%) para um vínculo ser considerado concluinte. */
const INTEGRALIZACAO_MINIMA_CONCLUINTE = 75

/**
 * A student is considered "concluinte" when they already integralized at least
 * 75% of the course subjects OR when their current period (periodoAtual) is at
 * or beyond the normal completion period (prazoIntegralizacaoSemestres) — i.e.,
 * they are in their final semester. Missing percentage counts as 0.
 */
function isConcluinte(row: StudentVinculoRow): boolean {
  const percentual = row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0
  if (percentual >= INTEGRALIZACAO_MINIMA_CONCLUINTE) return true
  return row.vinculo.periodoAtual >= row.vinculo.curso.prazoIntegralizacaoSemestres
}
