'use client'

import { useMemo } from 'react'

import { SuspensionTable } from '@/components/trancamentos/suspension-table'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { students } from '@/lib/mocks/students'

export function TrancamentosContent() {
  const trancados = useMemo(() => students.filter((student) => student.situacao === 'Trancado'), [])

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento de estudantes com matrícula trancada"
        title="Trancamentos"
      />

      <FadeIn delay={50}>
        <SuspensionTable students={trancados} />
      </FadeIn>
    </div>
  )
}
