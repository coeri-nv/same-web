'use client'

import { CalendarClock, FileText } from 'lucide-react'

import { FrequenciasImportContent } from '@/components/importacoes/frequencias-import-content'
import { MatriculasImportContent } from '@/components/importacoes/matriculas-import-content'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function ImportacoesContent() {
  return (
    <div className="space-y-6">
      <PageHeader
        description="Gerenciamento de importação de dados estudantis"
        title="Importações"
      />

      <FadeIn delay={50}>
        <Tabs defaultValue="matriculas">
          <TabsList>
            <TabsTrigger value="matriculas">
              <FileText className="size-4" />
              Relatório de Matrículas
            </TabsTrigger>
            <TabsTrigger value="frequencias">
              <CalendarClock className="size-4" />
              Relatório de Frequências
            </TabsTrigger>
          </TabsList>

          <TabsContent className="mt-4 space-y-4" value="matriculas">
            <MatriculasImportContent />
          </TabsContent>

          <TabsContent className="mt-4 space-y-4" value="frequencias">
            <FrequenciasImportContent />
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
