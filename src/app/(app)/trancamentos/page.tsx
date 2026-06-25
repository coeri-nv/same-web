'use client'

import { useMemo } from 'react'

import { SuspensionTable } from '@/components/trancamentos/suspension-table'
import { students } from '@/lib/mocks/students'

export default function TrancamentosPage() {
  const trancados = useMemo(() => students.filter((student) => student.situacao === 'Trancado'), [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Trancamentos</h2>
        <p className="text-muted-foreground text-sm">
          Acompanhamento de estudantes com matrícula trancada
        </p>
      </div>

      <SuspensionTable students={trancados} />
    </div>
  )
}
