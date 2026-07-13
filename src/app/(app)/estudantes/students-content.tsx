'use client'

import { BookOpen, Eye, UserCheck } from 'lucide-react'
import Link from 'next/link'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { Student, StudentEnrollment } from '@/types'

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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'
import { useApiStudents } from '@/hooks/use-api-students'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'

interface StudentsContentProps {
  fetchError?: boolean
  students: Student[]
}

/**
 * Each row in the student listing represents a single academic bond (vínculo).
 * A student with multiple vínculos will appear multiple times in the list.
 */
interface StudentVinculoRow {
  /** Unique key for this row (studentId + vinculoId) */
  rowKey: string
  /** Reference back to the parent student */
  student: Student
  /** The specific vínculo/enrollment this row represents */
  vinculo: StudentEnrollment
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

  // Derive filter options dynamically from data (no mock imports)
  const filterOptions = useMemo(() => {
    const cursoSet = new Set<string>()
    const periodSet = new Set<string>()
    // Collect all unique situation values from the data (no pre-population)
    // This preserves whatever the API returns, including unknown values
    const situacaoSet = new Set<string>()

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []
      if (vinculos.length === 0) {
        cursoSet.add(student.curso)
        periodSet.add(student.periodo_entrada)
        situacaoSet.add(student.situacao)
      }
      for (const v of vinculos) {
        cursoSet.add(v.curso)
        periodSet.add(v.periodo_entrada)
        situacaoSet.add(v.situacao)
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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const filters = { curso, nome, periodo, situacao }

  /** Flatten students into one row per vínculo, then filter */
  const filteredRows = useMemo(() => {
    const rows: StudentVinculoRow[] = []

    for (const student of students) {
      const vinculos = student.vinculos?.length ? student.vinculos : []

      if (vinculos.length === 0) {
        // Student has no vínculos — still show them using deprecated fields as fallback
        if (
          (filters.nome &&
            !student.nome_estudante.toLowerCase().includes(filters.nome.toLowerCase())) ||
          (filters.curso !== 'all' && student.curso !== filters.curso) ||
          (filters.situacao !== 'all' && student.situacao !== filters.situacao) ||
          (filters.periodo !== 'all' && student.periodo_entrada !== filters.periodo)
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
        // Name filter applies to the student, not the vínculo
        if (
          filters.nome &&
          !student.nome_estudante.toLowerCase().includes(filters.nome.toLowerCase())
        ) {
          continue
        }

        // Course filter applies to the vínculo's course
        if (filters.curso !== 'all' && vinculo.curso !== filters.curso) {
          continue
        }

        // Situation filter applies to the vínculo's situation
        if (filters.situacao !== 'all' && vinculo.situacao !== filters.situacao) {
          continue
        }

        // Period filter applies to the vínculo's period
        if (filters.periodo !== 'all' && vinculo.periodo_entrada !== filters.periodo) {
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
  }, [filters, students])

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
        <span className="text-muted-foreground max-w-50 truncate text-xs">{row.vinculo.curso}</span>
      ),
      className: 'hidden md:table-cell text-muted-foreground max-w-50 truncate',
      header: 'Curso',
      sortable: true,
      sortValue: (row) => row.vinculo.curso,
    },
    {
      accessorKey: 'vinculo.situacao',
      cell: (row) => <SituationBadge situacao={row.vinculo.situacao} />,
      exportAccessor: (row) => row.vinculo.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.vinculo.situacao,
    },
    {
      accessorKey: 'vinculo.integralizacao_porcentagem_disciplinas',
      cell: (row) => (
        <IntegralizationBar value={row.vinculo.integralizacao_porcentagem_disciplinas} />
      ),
      className: 'hidden sm:table-cell min-w-30',
      exportFormat: 'percentage',
      exportType: 'number',
      header: 'Integralização',
      sortable: true,
      sortValue: (row) => row.vinculo.integralizacao_porcentagem_disciplinas,
    },
    {
      accessorKey: 'vinculo.data_provavel_conclusao',
      cell: (row) => {
        // Parse ISO date as local to show correct Brazilian format
        const [y, m, d] = row.vinculo.data_provavel_conclusao.split('-').map(Number)
        const date = new Date(y, m - 1, d)
        return (
          <span className="text-muted-foreground text-xs">{date.toLocaleDateString('pt-BR')}</span>
        )
      },
      className: 'hidden lg:table-cell text-muted-foreground',
      exportAccessor: (row) => row.vinculo.data_provavel_conclusao,
      exportType: 'date',
      header: 'Conclusão Prevista',
      sortable: true,
      sortValue: (row) => row.vinculo.data_provavel_conclusao,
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
    reportKey: 'estudantes',
    title: 'Estudantes',
  })

  return (
    <div className="space-y-6">
      <PageHeader description="Listagem completa de estudantes matriculados" title="Estudantes" />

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
                      Filtrar por situação do vínculo (Cursando, Trancado, Concluinte)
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

      <FadeIn delay={100}>
        <div className="flex items-center justify-end">
          <ExportButton fileName="estudantes" loading={exportLoading} onExport={handleExport} />
        </div>
      </FadeIn>

      <FadeIn delay={120}>
        <DataTable
          columns={columns}
          data={filteredRows}
          emptyMessage={
            students.length === 0
              ? 'Nenhum estudante com vínculo ativo encontrado.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => row.rowKey}
        />
      </FadeIn>
    </div>
  )
}
