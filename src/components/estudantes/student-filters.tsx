'use client'

import { Search } from 'lucide-react'

import type { StudentSituation } from '@/types'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cursos } from '@/lib/mocks/courses'

export interface StudentFiltersValues {
  curso: string
  nome: string
  periodo: string
  situacao: 'all' | StudentSituation
}

interface StudentFiltersProps {
  filters: StudentFiltersValues
  onFilterChange: (key: keyof StudentFiltersValues, value: string) => void
}

const situacoes: StudentSituation[] = ['Cursando', 'Trancado', 'Concluinte']
const periodos = ['2022/1', '2023/1', '2023/2', '2024/1', '2024/2']

export function StudentFilters({ filters, onFilterChange }: StudentFiltersProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(180px,220px))]">
      <div className="relative min-w-0">
        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />

        <Input
          className="h-9 pl-9 text-sm"
          onChange={(e) => onFilterChange('nome', e.target.value)}
          placeholder="Nome"
          value={filters.nome}
        />
      </div>

      <Select onValueChange={(v) => onFilterChange('curso', v)} value={filters.curso}>
        <SelectTrigger className="h-10 w-full max-w-full min-w-0">
          <SelectValue className="truncate" placeholder="Curso" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem className="truncate" value="all">
            Todos os cursos
          </SelectItem>

          {cursos.map((curso) => (
            <SelectItem className="truncate" key={curso.id} value={curso.nome}>
              {curso.nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select onValueChange={(v) => onFilterChange('situacao', v)} value={filters.situacao}>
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

      <Select onValueChange={(v) => onFilterChange('periodo', v)} value={filters.periodo}>
        <SelectTrigger className="h-10 w-full max-w-full min-w-0">
          <SelectValue className="truncate" placeholder="Período de entrada" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="all">Todos os períodos</SelectItem>

          {periodos.map((p) => (
            <SelectItem className="truncate" key={p} value={p}>
              {p}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
