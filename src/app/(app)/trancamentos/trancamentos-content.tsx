'use client'

import { SuspensionTable } from '@/components/trancamentos/suspension-table'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { students } from '@/lib/mocks/students'

export function TrancamentosContent() {
  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento de estudantes com matrícula trancada"
        title="Trancamentos"
      />

      <FadeIn delay={50}>
        <SuspensionTable students={students} />
      </FadeIn>
    </div>
  )
}
