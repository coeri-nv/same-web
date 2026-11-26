'use client'

import {
  BarChart3,
  BookOpen,
  Ear,
  GraduationCap,
  Home,
  PauseCircle,
  Star,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { FiltroCascataCampo } from '@/lib/cascata'
import type { ApiEstudanteDTO as Student, ApiMatriculaDTO as StudentEnrollment } from '@/types/api'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { PageHeader } from '@/components/ui/page-header'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatsCard } from '@/components/ui/stats-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { ViewStudentButton } from '@/components/ui/view-student-button'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { ORDENACAO_PERIODO_DESC, useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercent } from '@/lib/utils'

/**
 * Each row in the student listing represents a single academic bond (matrícula/vínculo).
 * A student with multiple matrículas will appear multiple times in the list.
 */
interface StudentMatriculaRow {
  /** The specific matrícula/enrollment this row represents */
  matricula: StudentEnrollment
  /** Unique key for this row (studentId + matriculaId) */
  rowKey: string
  /** Reference back to the parent student */
  student: Student
}

interface StudentsContentProps {
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
  students: Student[]
}

export function StudentsContent({ initialError, students: initialStudents }: StudentsContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
    students,
  } = useApiStudents({ initialError, initialStudents })

  const [nome, setNome] = useQueryState('nome', parseAsString.withDefault(''))
  const [curso, setCurso] = useQueryState('curso', parseAsString.withDefault('all'))
  const [situacao, setSituacao] = useQueryState('situacao', parseAsString.withDefault('all'))
  const [periodo, setPeriodo] = useQueryState('periodo', parseAsString.withDefault('all'))

  /** Flatten students into one row per matrícula (base para opções e filtros) */
  const allRows = useMemo(() => {
    const rows: StudentMatriculaRow[] = []
    for (const student of students) {
      for (const matricula of student.matriculas) {
        rows.push({
          matricula,
          rowKey: `${student.id}-${matricula.id}`,
          student,
        })
      }
    }
    rows.sort((a, b) => a.student.nome.localeCompare(b.student.nome, 'pt-BR'))
    return rows
  }, [students])

  // Filtros em cascata: o curso é o filtro-mestre (lista completa, nunca
  // sanitizado); situação e período mostram apenas valores que coexistem com a
  // combinação atual (curso + um do outro), evitando combinações vazias.
  const campos = useMemo<Array<FiltroCascataCampo<StudentMatriculaRow>>>(
    () => [
      { getValue: (row) => row.matricula.curso.nome, key: 'curso' },
      { getValue: (row) => row.matricula.periodoEntrada, key: 'periodo' },
      { getValue: (row) => row.matricula.situacao, key: 'situacao' },
    ],
    [],
  )

  const filtros = useMemo(() => ({ curso, periodo, situacao }), [curso, periodo, situacao])

  const setters = useMemo(
    () => ({ curso: setCurso, periodo: setPeriodo, situacao: setSituacao }),
    [setCurso, setPeriodo, setSituacao],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    ordenacao: ORDENACAO_PERIODO_DESC,
    registros: allRows,
    setters,
  })

  // Opções do filtro-mestre curso (lista completa, derivada de todas as matrículas)
  const cursoOptions = useMemo(() => {
    const cursoSet = new Set(allRows.map((row) => row.matricula.curso.nome))
    return [
      { label: 'Todos os cursos', value: 'all' },
      ...[...cursoSet]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((c) => ({ label: c, value: c })),
    ]
  }, [allRows])

  /** Aplica os filtros do usuário às linhas (uma por matrícula) */
  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      // Name filter applies to the student
      if (nome && !row.student.nome.toLowerCase().includes(nome.toLowerCase())) return false
      // Course filter applies to the matrícula's course name
      if (curso !== 'all' && row.matricula.curso.nome !== curso) return false
      // Situation filter applies to the matrícula's situation
      if (situacao !== 'all' && row.matricula.situacao !== situacao) return false
      // Period filter applies to the matrícula's period
      if (periodo !== 'all' && row.matricula.periodoEntrada !== periodo) return false
      return true
    })
  }, [allRows, curso, nome, periodo, situacao])

  // Compute stats from the filtered (visible) rows only
  const stats = useMemo(() => {
    const totalMatriculas = filteredRows.length
    const estudantesSet = new Set<string>()
    const cursosSet = new Set<string>()
    let emCurso = 0
    let trancados = 0
    let integralizados = 0
    let alunoEspecial = 0
    let ouvinte = 0
    let regimeDomiciliar = 0

    for (const row of filteredRows) {
      estudantesSet.add(row.student.id)
      cursosSet.add(row.matricula.curso.nome)

      if (row.matricula.situacao === 'Em curso') emCurso++
      else if (row.matricula.situacao === 'Trancado') trancados++
      else if (row.matricula.situacao === 'Integralizado em fase escolar') integralizados++
      else if (row.matricula.situacao === 'Aluno especial') alunoEspecial++
      else if (row.matricula.situacao === 'Ouvinte') ouvinte++
      else if (row.matricula.situacao === 'Regime domiciliar') regimeDomiciliar++
    }

    return {
      alunoEspecial,
      cursosDistintos: cursosSet.size,
      emCurso,
      integralizados,
      ouvinte,
      regimeDomiciliar,
      totalEstudantes: estudantesSet.size,
      totalMatriculas,
      trancados,
    }
  }, [filteredRows])

  const columns: Column<StudentMatriculaRow>[] = [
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
      accessorKey: 'matricula.codigoMatricula',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.matricula.codigoMatricula}
        </span>
      ),
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.matricula.codigoMatricula,
      header: 'Matrícula',
      sortable: true,
      sortValue: (row) => row.matricula.codigoMatricula,
      tooltip: 'Código da matrícula do estudante',
    },
    {
      accessorKey: 'matricula.curso.nome',
      cell: (row) => (
        <span className="text-muted-foreground max-w-50 truncate text-xs">
          {row.matricula.curso.nome}
        </span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-50 truncate',
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.matricula.curso.nome,
      tooltip: 'Curso ao qual o estudante está vinculado',
    },
    {
      accessorKey: 'matricula.situacao',
      cell: (row) => <SituationBadge situacao={row.matricula.situacao} />,
      exportAccessor: (row) => row.matricula.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.matricula.situacao,
      tooltip: 'Situação atual da matrícula (Em curso, Trancado, Integralizado, etc.)',
    },
    {
      accessorKey: 'matricula.integralizacaoPorcentagemDisciplinas',
      cell: (row) => (
        <IntegralizationBar value={row.matricula.integralizacaoPorcentagemDisciplinas ?? 0} />
      ),
      className: 'hidden sm:table-cell min-w-30',
      exportAccessor: (row) => row.matricula.integralizacaoPorcentagemDisciplinas ?? 0,
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.matricula.integralizacaoPorcentagemDisciplinas ?? 0,
      tooltip: 'Percentual de disciplinas integralizadas pelo estudante',
    },
    {
      accessorKey: 'matricula.dataProvavelConclusao',
      cell: (row) => {
        if (!row.matricula.dataProvavelConclusao) {
          return <span className="text-muted-foreground text-xs">—</span>
        }
        const [y, m, d] = row.matricula.dataProvavelConclusao.split('-').map(Number)
        const date = new Date(y, m - 1, d)
        return (
          <span className="text-muted-foreground text-xs">{date.toLocaleDateString('pt-BR')}</span>
        )
      },
      className: 'hidden lg:table-cell text-muted-foreground',
      exportAccessor: (row) => row.matricula.dataProvavelConclusao,
      exportType: 'date',
      header: 'Conclusão Prevista',
      sortable: true,
      sortValue: (row) => row.matricula.dataProvavelConclusao ?? '',
      tooltip: 'Data prevista para conclusão do curso',
    },
    {
      accessorKey: 'matricula.ultimaModificacaoStatus',
      cell: (row) => {
        if (!row.matricula.ultimaModificacaoStatus) {
          return <span className="text-muted-foreground text-xs">—</span>
        }
        const date = new Date(row.matricula.ultimaModificacaoStatus)
        return (
          <span className="text-muted-foreground text-xs">{date.toLocaleDateString('pt-BR')}</span>
        )
      },
      className: 'hidden lg:table-cell text-muted-foreground',
      exportAccessor: (row) => row.matricula.ultimaModificacaoStatus,
      exportType: 'date',
      header: 'Última Alteração',
      sortable: true,
      sortValue: (row) => row.matricula.ultimaModificacaoStatus ?? '',
      tooltip: 'Data da última alteração na situação da matrícula',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <ViewStudentButton matriculaId={row.matricula.id} studentId={row.student.id} />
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
    reportKey: 'estudantes',
    title: 'Estudantes',
  })

  if (students.length === 0 && !error) {
    return (
      <div className="space-y-6">
        <PageHeader description="Listagem completa de estudantes matriculados" title="Estudantes" />
        <ImportEmptyState
          description="Importe um relatório de matrículas para começar."
          icon={Users}
          tab="matriculas"
          title="Nenhum estudante encontrado"
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader description="Listagem completa de estudantes matriculados" title="Estudantes" />

      {/* Error banner  */}
      {error && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      {/* Stats cards */}
      <FadeIn delay={50}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-5">
          <StatsCard
            description={`${formatNumber(stats.totalEstudantes)} estudante${stats.totalEstudantes !== 1 ? 's' : ''} cadastrado${stats.totalEstudantes !== 1 ? 's' : ''}`}
            icon={Users}
            title="Total de Estudantes"
            tooltip="Quantidade de estudantes cadastrados no sistema"
            value={stats.totalEstudantes}
            variant="blue"
          />
          <StatsCard
            description={`${formatNumber(stats.totalMatriculas)} matrícula${stats.totalMatriculas !== 1 ? 's' : ''} ativa${stats.totalMatriculas !== 1 ? 's' : ''}`}
            icon={BarChart3}
            title="Total de Matrículas"
            tooltip="Quantidade total de matrículas ativas no sistema"
            value={stats.totalMatriculas}
            variant="violet"
          />
          <StatsCard
            description={`${formatNumber(stats.cursosDistintos)} curso${stats.cursosDistintos !== 1 ? 's' : ''} diferente${stats.cursosDistintos !== 1 ? 's' : ''}`}
            icon={BookOpen}
            title="Cursos"
            tooltip="Quantidade de cursos distintos com matrículas ativas"
            value={stats.cursosDistintos}
          />
          <StatsCard
            description={`${formatPercent(stats.emCurso, stats.totalMatriculas)} das matrículas`}
            icon={TrendingUp}
            title="Em Curso"
            tooltip="Matrículas com situação ativa (Cursando)"
            value={stats.emCurso}
            variant="emerald"
          />
          <StatsCard
            description={`${formatPercent(stats.trancados, stats.totalMatriculas)} das matrículas`}
            icon={PauseCircle}
            title="Trancados"
            tooltip="Matrículas com situação Trancado"
            value={stats.trancados}
            variant="amber"
          />
          <StatsCard
            description={`${formatPercent(stats.integralizados, stats.totalMatriculas)} das matrículas`}
            icon={GraduationCap}
            title="Integralizados"
            tooltip="Matrículas com situação Integralizado em fase escolar"
            value={stats.integralizados}
            variant="blue"
          />
          <StatsCard
            description={`${formatPercent(stats.alunoEspecial, stats.totalMatriculas)} das matrículas`}
            icon={Star}
            title="Aluno Especial"
            tooltip="Matrículas com situação Aluno especial"
            value={stats.alunoEspecial}
            variant="violet"
          />
          <StatsCard
            description={`${formatPercent(stats.ouvinte, stats.totalMatriculas)} das matrículas`}
            icon={Ear}
            title="Ouvinte"
            tooltip="Matrículas com situação Ouvinte"
            value={stats.ouvinte}
          />
          <StatsCard
            description={`${formatPercent(stats.regimeDomiciliar, stats.totalMatriculas)} das matrículas`}
            icon={Home}
            title="Regime Domiciliar"
            tooltip="Matrículas com situação Regime domiciliar"
            value={stats.regimeDomiciliar}
            variant="violet"
          />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          customFilters={[
            {
              icon: BookOpen,
              label: 'Curso',
              onChange: (v) => setCurso(v),
              options: cursoOptions,
              placeholder: 'todos os cursos',
              value: curso,
            },
          ]}
          extraFilters={
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 px-1">
                <UserCheck className="text-foreground/60 size-3.5 shrink-0" />
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-foreground/70 text-xs font-semibold tracking-wider uppercase">
                        Situação
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Filtrar por situação da matrícula (Em curso, Trancado, Integralizado, etc.)
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Select onValueChange={(v) => setSituacao(v)} value={situacao}>
                <SelectTrigger className="h-10 w-full max-w-full min-w-0">
                  <SelectValue className="truncate" placeholder="Situação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as situações</SelectItem>
                  {opcoesCascata.situacao.map((opt) => (
                    <SelectItem className="truncate" key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
          hasActiveFilters={
            nome !== '' || curso !== 'all' || periodo !== 'all' || situacao !== 'all'
          }
          nameFilter={{ onChange: (v) => setNome(v), value: nome }}
          onClear={() => {
            setCurso('all')
            setNome('')
            setPeriodo('all')
            setSituacao('all')
          }}
          periodFilter={{
            onChange: (v) => setPeriodo(v),
            options: opcoesCascata.periodo,
            value: periodo,
          }}
        />
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estudantes"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={refetch}
            refreshing={refetching}
          />
        </div>
      </FadeIn>

      <FadeIn delay={200}>
        <DataTable
          columns={columns}
          data={filteredRows}
          emptyMessage={
            students.length === 0
              ? 'Nenhum estudante encontrado. Importe um relatório de matrículas para começar.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => row.rowKey}
        />
      </FadeIn>
    </div>
  )
}
