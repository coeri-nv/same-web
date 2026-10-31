'use client'

import { AlertTriangle, Briefcase, CalendarClock, FileText } from 'lucide-react'
import { parseAsStringEnum, useQueryState } from 'nuqs'
import { toast } from 'sonner'

import { EstagiosImportContent } from '@/components/importacoes/estagios-import-content'
import { FrequenciasImportContent } from '@/components/importacoes/frequencias-import-content'
import { MatriculasImportContent } from '@/components/importacoes/matriculas-import-content'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { useImportBlockStore } from '@/stores/import-block-store'

export function ImportacoesContent() {
  const [tab, setTab] = useQueryState(
    'tab',
    parseAsStringEnum(['estagios', 'matriculas', 'frequencias']).withDefault('matriculas'),
  )

  const isImporting = useImportBlockStore((state) => state.isImporting)

  return (
    <div className="space-y-6">
      <PageHeader
        description="Gerenciamento de importação de dados estudantis"
        title="Importações"
      />

      <FadeIn delay={50}>
        <Tabs
          onValueChange={(value) => {
            if (isImporting) {
              toast.warning('Importação em andamento', {
                description: 'Aguarde a conclusão da importação antes de alternar de relatório.',
                duration: 3_000,
              })
              return
            }
            setTab(value as 'estagios' | 'frequencias' | 'matriculas')
          }}
          value={tab}
        >
          <TabsList>
            <TabsTrigger
              className={cn(isImporting && 'cursor-not-allowed opacity-50')}
              value="matriculas"
            >
              <FileText className="size-4" />
              Relatório de Matrículas
            </TabsTrigger>
            <TabsTrigger
              className={cn(isImporting && 'cursor-not-allowed opacity-50')}
              value="frequencias"
            >
              <CalendarClock className="size-4" />
              Relatório de Frequências
            </TabsTrigger>
            <TabsTrigger
              className={cn(isImporting && 'cursor-not-allowed opacity-50')}
              value="estagios"
            >
              <Briefcase className="size-4" />
              Relatório de Estágios
            </TabsTrigger>
          </TabsList>

          {isImporting && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
              <AlertTriangle className="size-3.5 shrink-0" />
              <p>
                <strong>Importação em andamento.</strong> A navegação entre os relatórios está
                bloqueada até a conclusão.
              </p>
            </div>
          )}

          <TabsContent className="mt-4 space-y-4" value="matriculas">
            <FadeIn delay={15} direction="up">
              <MatriculasImportContent />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-4 space-y-4" value="frequencias">
            <FadeIn delay={15} direction="up">
              <FrequenciasImportContent />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-4 space-y-4" value="estagios">
            <FadeIn delay={15} direction="up">
              <EstagiosImportContent />
            </FadeIn>
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
