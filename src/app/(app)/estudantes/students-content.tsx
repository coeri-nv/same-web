'use client'

import { Eye, UserCheck } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import type { StudentFiltersValues } from '@/components/estudantes/student-filters'
import type { Column } from '@/components/ui/data-table'
import type { Student } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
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
import { dynamicRoutes } from '@/config/routes'
import { students } from '@/lib/mocks/students'

const situacoes = ['Cursando', 'Trancado', 'Concluinte']

export function StudentsContent() {
  const [filters, setFilters] = useState<StudentFiltersValues>({
    curso: 'all',
    nome: '',
    periodo: 'all',
    situacao: 'all',
  })

  const handleFilterChange = (key: keyof StudentFiltersValues, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const filteredStudents = useMemo(() => {
    return students
      .filter((student) => {
        if (
          filters.nome &&
          !student.nome_estudante.toLowerCase().includes(filters.nome.toLowerCase())
        ) {
          return false
        }

        if (filters.curso !== 'all' && student.curso !== filters.curso) {
          return false
        }

        if (filters.situacao !== 'all' && student.situacao !== filters.situacao) {
          return false
        }

        if (filters.periodo !== 'all' && student.periodo_entrada !== filters.periodo) {
          return false
        }

        return true
      })
      .sort((a, b) => a.nome_estudante.localeCompare(b.nome_estudante, 'pt-BR'))
  }, [filters])

  const columns: Column<Student>[] = [
    {
      accessorKey: 'nome_estudante',
      cell: (row) => (
        <div>
          <p className="text-xs font-medium">{row.nome_estudante}</p>
          <p className="text-muted-foreground text-[10px]">{row.matricula}</p>
        </div>
      ),
      header: 'Aluno',
      sortable: true,
    },
    {
      accessorKey: 'curso',
      className: 'hidden md:table-cell text-muted-foreground max-w-40 truncate',
      header: 'Curso',
      sortable: true,
    },
    {
      accessorKey: 'situacao',
      cell: (row) => <SituationBadge situacao={row.situacao} />,
      header: 'Situação',
    },
    {
      accessorKey: 'integralizacao_porcentagem_disciplinas',
      cell: (row) => <IntegralizationBar value={row.integralizacao_porcentagem_disciplinas} />,
      className: 'hidden sm:table-cell min-w-30',
      header: 'Integralização',
    },
    {
      accessorKey: 'data_provavel_conclusao',
      className: 'hidden lg:table-cell text-muted-foreground',
      header: 'Conclusão Prevista',
    },
    {
      accessorKey: 'acoes',
      cell: (row) => (
        <Button asChild className="size-8" size="icon" variant="ghost">
          <Link href={dynamicRoutes.estudante(row.id)}>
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

  return (
    <div className="space-y-6">
      <PageHeader description="Listagem completa de estudantes matriculados" title="Estudantes" />

      <FadeIn delay={50}>
        <FilterBar
          courseFilter={{ onChange: (v) => handleFilterChange('curso', v), value: filters.curso }}
          extraFilters={
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 px-1">
                <UserCheck className="text-foreground/60 size-3.5 shrink-0" />
                <span className="text-foreground/70 text-xs font-semibold tracking-wider uppercase">
                  Situação
                </span>
              </div>
              <Select
                onValueChange={(v) => handleFilterChange('situacao', v)}
                value={filters.situacao}
              >
                <SelectTrigger className="h-10 w-full max-w-full min-w-0">
                  <SelectValue className="truncate" placeholder="Situação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as situações</SelectItem>
                  {situacoes.map((s) => (
                    <SelectItem className="truncate" key={s} value={s}>
                      {s}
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
          nameFilter={{ onChange: (v) => handleFilterChange('nome', v), value: filters.nome }}
          onClear={() => setFilters({ curso: 'all', nome: '', periodo: 'all', situacao: 'all' })}
          periodFilter={{
            onChange: (v) => handleFilterChange('periodo', v),
            value: filters.periodo,
          }}
        />
      </FadeIn>

      <FadeIn delay={100}>
        <DataTable
          columns={columns}
          data={filteredStudents}
          emptyMessage="Nenhum estudante encontrado."
          keyExtractor={(row) => row.id}
        />
      </FadeIn>
    </div>
  )
}
