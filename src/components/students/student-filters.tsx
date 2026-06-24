'use client'

import { Search } from 'lucide-react'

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
  coordenacao: string
  curso: string
  matricula: string
  nome: string
  periodo: string
  situacao: string
}

interface StudentFiltersProps {
  filters: StudentFiltersValues
  onFilterChange: (key: keyof StudentFiltersValues, value: string) => void
}

const situacoes = ['Cursando', 'Trancado', 'Concluinte', 'Evadido', 'Formado', 'Jubilado']
const coordenacoes = [
  'Coordenadoria de Informática',
  'Coordenadoria de Matemática',
  'Coordenadoria de Gestão e Negócios',
  'Coordenadoria de Agropecuária',
]
const periodos = ['2022/1', '2023/1', '2023/2', '2024/1', '2024/2']

export function StudentFilters({ filters, onFilterChange }: StudentFiltersProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <div className="relative">
        <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
        <Input
          className="pl-8 text-xs"
          onChange={(e) => onFilterChange('nome', e.target.value)}
          placeholder="Nome"
          value={filters.nome}
        />
      </div>

      <div className="relative">
        <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
        <Input
          className="pl-8 text-xs"
          onChange={(e) => onFilterChange('matricula', e.target.value)}
          placeholder="Matrícula"
          value={filters.matricula}
        />
      </div>

      <Select onValueChange={(v) => onFilterChange('curso', v)} value={filters.curso}>
        <SelectTrigger className="text-xs">
          <SelectValue placeholder="Curso" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem className="text-xs" value="all">
            Todos os cursos
          </SelectItem>
          {cursos.map((curso) => (
            <SelectItem className="text-xs" key={curso.id} value={curso.nome}>
              {curso.nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select onValueChange={(v) => onFilterChange('situacao', v)} value={filters.situacao}>
        <SelectTrigger className="text-xs">
          <SelectValue placeholder="Situação" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem className="text-xs" value="all">
            Todas as situações
          </SelectItem>
          {situacoes.map((s) => (
            <SelectItem className="text-xs" key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select onValueChange={(v) => onFilterChange('coordenacao', v)} value={filters.coordenacao}>
        <SelectTrigger className="text-xs">
          <SelectValue placeholder="Coordenação" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem className="text-xs" value="all">
            Todas as coordenações
          </SelectItem>
          {coordenacoes.map((c) => (
            <SelectItem className="text-xs" key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select onValueChange={(v) => onFilterChange('periodo', v)} value={filters.periodo}>
        <SelectTrigger className="text-xs">
          <SelectValue placeholder="Período de entrada" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem className="text-xs" value="all">
            Todos os períodos
          </SelectItem>
          {periodos.map((p) => (
            <SelectItem className="text-xs" key={p} value={p}>
              {p}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
