'use client'

import { useMemo, useState } from 'react'

import { StudentFilters, type StudentFiltersValues } from '@/components/estudantes/student-filters'
import { StudentTable } from '@/components/estudantes/student-table'
import { students } from '@/lib/mocks/students'

export default function StudentsPage() {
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Estudantes</h2>
        <p className="text-muted-foreground text-sm">
          Listagem completa de estudantes matriculados
        </p>
      </div>

      <StudentFilters filters={filters} onFilterChange={handleFilterChange} />

      <StudentTable students={filteredStudents} />
    </div>
  )
}
