'use client'

import { BarChart3, BookOpen, GraduationCap, ListChecks, Trophy, Users } from 'lucide-react'
import { parseAsStringEnum, useQueryState } from 'nuqs'
import { useEffect } from 'react'

import type { ApiError } from '@/lib/api'
import type {
  ApiCursoDTO as Curso,
  ApiFrequenciaDTO as Frequencia,
  ApiEstudanteDTO as Student,
} from '@/types/api'

import { FrequenciasClasses } from '@/components/frequencias/frequencias-classes'
import { FrequenciasDisciplinas } from '@/components/frequencias/frequencias-disciplinas'
import { FrequenciasFaixas } from '@/components/frequencias/frequencias-faixas'
import { FrequenciasGeral } from '@/components/frequencias/frequencias-geral'
import { FrequenciasProfessores } from '@/components/frequencias/frequencias-professores'
import { FrequenciasRanking } from '@/components/frequencias/frequencias-ranking'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApiFrequencias } from '@/hooks/use-api-frequencias'
import { handleApiError } from '@/lib/toast-errors'

const TABS = ['disciplinas', 'faixas', 'geral', 'professores', 'ranking', 'classes'] as const

interface FrequenciasContentProps {
  cursos: Curso[]
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
  initialFrequencias: Frequencia[]
  students: Student[]
}

type TabFrequencias = (typeof TABS)[number]

/** Descrição curta exibida no topo de cada aba. */
const TAB_DESCRIPTIONS: Record<TabFrequencias, string> = {
  classes:
    'Mostra as faltas por classe, para comparar como cada classe está e ver em quais há mais alunos acima do limite de faltas.',
  disciplinas:
    'Mostra as faltas por disciplina: quantos alunos foram acompanhados em cada uma, quantos registros existem e em quais disciplinas há mais alunos reprovados por falta.',
  faixas:
    'Separa os alunos em grupos conforme o quanto faltaram, de poucas faltas até a reprovação por frequência. Ajuda a ver quantos alunos estão em cada situação e quem são eles.',
  geral:
    'Reúne todas as frequências em uma única tabela. No topo você vê o resumo geral e pode filtrar por aluno, disciplina, classe, professor ou situação para encontrar um caso específico.',
  professores:
    'Mostra as faltas por professor: quantas disciplinas cada um acompanha, quantos registros de frequência existem e em quais disciplinas há mais reprovações por falta.',
  ranking:
    'Coloca os alunos em ordem de quem tem mais faltas, mostrando o percentual de faltas de cada um. Serve para identificar rapidamente os casos que precisam de atenção.',
}

export function FrequenciasContent({
  cursos,
  initialError,
  initialFrequencias,
  students,
}: FrequenciasContentProps) {
  const [tab, setTab] = useQueryState<TabFrequencias>(
    'tab',
    parseAsStringEnum<TabFrequencias>([...TABS]).withDefault('geral'),
  )

  const {
    error,
    errorDetails,
    errorMessage,
    frequencias,
    loading: refetching,
    refetch,
  } = useApiFrequencias({ initialError, initialFrequencias })

  // Show validation errors as toasts (avoids double notifications with the ErrorBanner)
  useEffect(() => {
    if (errorDetails?.code === 'VALIDATION_ERROR') {
      handleApiError(errorDetails, {
        action: {
          label: 'Tentar novamente',
          onClick: () => void refetch(),
        },
        fallbackMessage: 'Erro de validação nos dados.',
      })
    }
  }, [errorDetails, refetch])

  return (
    <div className="space-y-6">
      <PageHeader
        description="Acompanhamento de frequências dos estudantes por disciplina, classe e professor"
        title="Frequências"
      />

      {error && errorDetails?.code !== 'VALIDATION_ERROR' && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      <FadeIn delay={50}>
        <Tabs onValueChange={(value) => setTab(value as TabFrequencias)} value={tab}>
          <TabsList className="no-scrollbar mb-4 w-full flex-nowrap overflow-x-auto sm:w-fit">
            <TabsTrigger value="geral">
              <ListChecks className="size-3.5" />
              Geral
            </TabsTrigger>
            <TabsTrigger value="ranking">
              <Trophy className="size-3.5" />
              Ranking de Faltas
            </TabsTrigger>
            <TabsTrigger value="faixas">
              <BarChart3 className="size-3.5" />
              Faixas
            </TabsTrigger>
            <TabsTrigger value="disciplinas">
              <BookOpen className="size-3.5" />
              Disciplinas
            </TabsTrigger>
            <TabsTrigger value="classes">
              <Users className="size-3.5" />
              Classes
            </TabsTrigger>
            <TabsTrigger value="professores">
              <GraduationCap className="size-3.5" />
              Professores
            </TabsTrigger>
          </TabsList>

          <p className="text-muted-foreground mb-4 max-w-4xl text-sm">{TAB_DESCRIPTIONS[tab]}</p>

          <TabsContent className="mt-0 space-y-6" value="geral">
            <FadeIn delay={15} direction="up" duration={300}>
              <FrequenciasGeral
                cursos={cursos}
                frequencias={frequencias}
                onRefresh={refetch}
                refreshing={refetching}
                students={students}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0" value="ranking">
            <FadeIn delay={30} direction="up" duration={300}>
              <FrequenciasRanking
                cursos={cursos}
                frequencias={frequencias}
                onRefresh={refetch}
                refreshing={refetching}
                students={students}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0" value="faixas">
            <FadeIn delay={40} direction="up" duration={300}>
              <FrequenciasFaixas
                cursos={cursos}
                frequencias={frequencias}
                onRefresh={refetch}
                refreshing={refetching}
                students={students}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0" value="disciplinas">
            <FadeIn delay={45} direction="up" duration={300}>
              <FrequenciasDisciplinas
                cursos={cursos}
                frequencias={frequencias}
                onRefresh={refetch}
                refreshing={refetching}
                students={students}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0" value="classes">
            <FadeIn delay={60} direction="up" duration={300}>
              <FrequenciasClasses
                cursos={cursos}
                frequencias={frequencias}
                onRefresh={refetch}
                refreshing={refetching}
                students={students}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0" value="professores">
            <FadeIn delay={75} direction="up" duration={300}>
              <FrequenciasProfessores
                cursos={cursos}
                frequencias={frequencias}
                onRefresh={refetch}
                refreshing={refetching}
                students={students}
              />
            </FadeIn>
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
