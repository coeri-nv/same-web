'use client'

import { useMemo } from 'react'

import { DismissalTable } from '@/components/jubilamentos/dismissal-table'
import { cursos } from '@/lib/mocks/courses'
import { students } from '@/lib/mocks/students'

export default function JubilamentosPage() {
  const allStudents = useMemo(() => students, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Jubilamentos</h2>
        <p className="text-muted-foreground text-sm">
          Acompanhamento de estudantes jubilados e em risco de jubilamento
        </p>
      </div>

      <DismissalTable cursos={cursos} students={allStudents} />
    </div>
  )
}
