'use client'

import {
  BarChart3,
  BookOpen,
  Ear,
  Eye,
  GraduationCap,
  Home,
  PauseCircle,
  Star,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstudanteDTO as Student, ApiMatriculaDTO as StudentEnrollment } from '@/types/api'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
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
import { dynamicRoutes } from '@/config/routes'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber } from '@/lib/utils'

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
  fetchError?: boolean
  students: Student[]
}

export function StudentsContent({ fetchError, students: initialStudents }: StudentsContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    loading: refetching,
    refetch,
    students,
  } = useApiStudents({ initialError: fetchError, initialStudents })

  const [nome, setNome] = useQueryState('nome', parseAsString.withDefault(''))
  const [curso, setCurso] = useQueryState('curso', parseAsString.withDefault('all'))
  const [situacao, setSituacao] = useQueryState('situacao', parseAsString.withDefault('all'))
  const [periodo, setPeriodo] = useQueryState('periodo', parseAsString.withDefault('all'))

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const filters = { curso, nome, periodo, situacao }

  /** Flatten students into one row per matrícula, then filter */
  const filteredRows = useMemo(() => {
    const rows: StudentMatriculaRow[] = []

    for (const student of students) {
      for (const matricula of student.matriculas) {
        // Name filter applies to the student
        if (filters.nome && !student.nome.toLowerCase().includes(filters.nome.toLowerCase())) {
          continue
        }

        // Course filter applies to the matrícula's course name
        if (filters.curso !== 'all' && matricula.curso.nome !== filters.curso) {
          continue
        }

        // Situation filter applies to the matrícula's situation
        if (filters.situacao !== 'all' && matricula.situacao !== filters.situacao) {
          continue
        }

        // Period filter applies to the matrícula's period
        if (filters.periodo !== 'all' && matricula.periodoEntrada !== filters.periodo) {
          continue
        }

        rows.push({
          matricula,
          rowKey: `${student.id}-${matricula.id}`,
          student,
        })
      }
    }

    rows.sort((a, b) => a.student.nome.localeCompare(b.student.nome, 'pt-BR'))

    return rows
  }, [filters, students])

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

  // Derive filter options dynamically from data (no mock imports)
  const filterOptions = useMemo(() => {
    const cursoSet = new Set<string>()
    const periodSet = new Set<string>()
    const situacaoSet = new Set<string>()

    for (const student of students) {
      for (const matricula of student.matriculas) {
        cursoSet.add(matricula.curso.nome)
        periodSet.add(matricula.periodoEntrada)
        situacaoSet.add(matricula.situacao)
      }
    }

    const cursoOptions = [
      { label: 'Todos os cursos', value: 'all' },
      ...[...cursoSet]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((c) => ({ label: c, value: c })),
    ]
    const situacaoOptions = [...situacaoSet]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((s) => ({ label: s, value: s }))
    const periodOptions = [...periodSet]
      .sort((a, b) => b.localeCompare(a))
      .map((p) => ({ label: p, value: p }))

    return { cursoOptions, periodOptions, situacaoOptions }
  }, [students])

  const columns: Column<StudentMatriculaRow>[] = [
    {
      accessorKey: 'student.nome',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.student.nome}</p>
          <p className="text-muted-foreground text-[10px]">{row.matricula.codigoMatricula}</p>
        </div>
      ),
      exportAccessor: (row) => `${row.student.nome} (${row.matricula.codigoMatricula})`,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.student.nome,
      tooltip: 'Nome do estudante e código da matrícula',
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
        <IntegralizationBar value={row.matricula.integralizacaoPorcentagemDisciplinas} />
      ),
      className: 'hidden sm:table-cell min-w-30',
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.matricula.integralizacaoPorcentagemDisciplinas,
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
    reportKey: 'estudantes',
    title: 'Estudantes',
  })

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
            description={`${stats.totalMatriculas > 0 ? ((stats.emCurso / stats.totalMatriculas) * 100).toFixed(0) : 0}% das matrículas`}
            icon={TrendingUp}
            title="Em Curso"
            tooltip="Matrículas com situação ativa (Cursando)"
            value={stats.emCurso}
            variant="emerald"
          />
          <StatsCard
            description={`${stats.totalMatriculas > 0 ? ((stats.trancados / stats.totalMatriculas) * 100).toFixed(0) : 0}% das matrículas`}
            icon={PauseCircle}
            title="Trancados"
            tooltip="Matrículas com situação Trancado"
            value={stats.trancados}
            variant="amber"
          />
          <StatsCard
            description={`${formatNumber(stats.integralizados)} matrícula${stats.integralizados !== 1 ? 's' : ''} integralizada${stats.integralizados !== 1 ? 's' : ''}`}
            icon={GraduationCap}
            title="Integralizados"
            tooltip="Matrículas com situação Integralizado em fase escolar"
            value={stats.integralizados}
            variant="blue"
          />
          <StatsCard
            description={`${stats.totalMatriculas > 0 ? ((stats.alunoEspecial / stats.totalMatriculas) * 100).toFixed(0) : 0}% das matrículas`}
            icon={Star}
            title="Aluno Especial"
            tooltip="Matrículas com situação Aluno especial"
            value={stats.alunoEspecial}
            variant="violet"
          />
          <StatsCard
            description={`${stats.totalMatriculas > 0 ? ((stats.ouvinte / stats.totalMatriculas) * 100).toFixed(0) : 0}% das matrículas`}
            icon={Ear}
            title="Ouvinte"
            tooltip="Matrículas com situação Ouvinte"
            value={stats.ouvinte}
          />
          <StatsCard
            description={`${stats.totalMatriculas > 0 ? ((stats.regimeDomiciliar / stats.totalMatriculas) * 100).toFixed(0) : 0}% das matrículas`}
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
              options: filterOptions.cursoOptions,
              placeholder: 'todos os cursos',
              value: filters.curso,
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
              <Select onValueChange={(v) => setSituacao(v)} value={filters.situacao}>
                <SelectTrigger className="h-10 w-full max-w-full min-w-0">
                  <SelectValue className="truncate" placeholder="Situação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as situações</SelectItem>
                  {filterOptions.situacaoOptions.map((opt) => (
                    <SelectItem className="truncate" key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
          hasActiveFilters={
            filters.nome !== '' ||
            filters.curso !== 'all' ||
            filters.periodo !== 'all' ||
            filters.situacao !== 'all'
          }
          nameFilter={{ onChange: (v) => setNome(v), value: filters.nome }}
          onClear={() => {
            setCurso('all')
            setNome('')
            setPeriodo('all')
            setSituacao('all')
          }}
          periodFilter={{
            onChange: (v) => setPeriodo(v),
            options: filterOptions.periodOptions,
            value: filters.periodo,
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
              ? 'Nenhum estudante encontrado.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => row.rowKey}
        />
      </FadeIn>
    </div>
  )
}
