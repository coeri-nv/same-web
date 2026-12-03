'use client'

import { BarChart3, Building2, CalendarClock, Clock, GraduationCap, ListChecks } from 'lucide-react'
import { parseAsStringEnum, useQueryState } from 'nuqs'
import { useEffect } from 'react'

import type { ApiError } from '@/lib/api'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { EstagiosCargas } from '@/components/estagios/estagios-cargas'
import { EstagiosConvenios } from '@/components/estagios/estagios-convenios'
import { EstagiosCursos } from '@/components/estagios/estagios-cursos'
import { EstagiosGeral } from '@/components/estagios/estagios-geral'
import { EstagiosOrientadores } from '@/components/estagios/estagios-orientadores'
import { EstagiosPeriodo } from '@/components/estagios/estagios-periodo'
import { EstagiosPlanoAtividades } from '@/components/estagios/estagios-plano-atividades'
import { EstagiosPrazos } from '@/components/estagios/estagios-prazos'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApiEstagios } from '@/hooks/use-api-estagios'
import { handleApiError } from '@/lib/toast-errors'

const TABS = [
  'cargas',
  'convenios',
  'cursos',
  'geral',
  'orientadores',
  'periodo',
  'plano',
  'prazos',
] as const

interface EstagiosContentProps {
  estagios: Estagio[]
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
}

type TabEstagios = (typeof TABS)[number]

/** Descrição curta exibida no topo de cada aba. */
const TAB_DESCRIPTIONS: Record<TabEstagios, string> = {
  cargas:
    'Agrupa os estágios pela quantidade de horas que cada aluno precisa cumprir, separando os obrigatórios dos não obrigatórios. Ajuda a ver quantas horas os estágios costumam ter e quais não informam essa informação.',
  convenios:
    'Mostra os estágios por empresa parceira (convênio): quantos estágios cada uma recebeu, de quais cursos, quantas horas no total e quantos estão atrasados.',
  cursos:
    'Mostra como os estágios estão distribuídos entre os cursos: quantos estão em andamento, quantos já terminaram e quantos estão atrasados em cada curso.',
  geral:
    'Reúne todos os estágios em uma única tabela. No topo você vê o resumo geral e pode usar os filtros para encontrar um aluno, curso ou situação específica.',
  orientadores:
    'Mostra quantos estágios cada orientador acompanha, quantos já terminaram, quantos estão atrasados e em quantos falta entregar o plano de atividades.',
  periodo:
    'Mostra quantos estágios começaram e quantos terminaram em cada mês, ajudando a ver se o número de estágios está crescendo ou diminuindo ao longo do tempo.',
  plano:
    'Mostra quais estágios já têm o plano de atividades entregue e quais ainda estão pendentes, para saber com quem cobrar o documento.',
  prazos:
    'Mostra quais estágios estão dentro do prazo, quais já passaram da data prevista para terminar e quais ainda vão começar. Também lista os que estão atrasados e há quantos dias.',
}

export function EstagiosContent({ estagios: initialEstagios, initialError }: EstagiosContentProps) {
  const [tab, setTab] = useQueryState<TabEstagios>(
    'tab',
    parseAsStringEnum<TabEstagios>([...TABS]).withDefault('geral'),
  )

  const {
    error,
    errorDetails,
    errorMessage,
    estagios,
    loading: refetching,
    refetch,
  } = useApiEstagios({ initialError, initialEstagios })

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
        description="Listagem completa de estágios a partir do relatório de estágios"
        title="Estágios"
      />

      {/* Error banner */}
      {error && errorDetails?.code !== 'VALIDATION_ERROR' && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      <FadeIn delay={50}>
        <Tabs onValueChange={(value) => setTab(value as TabEstagios)} value={tab}>
          <TabsList className="no-scrollbar mb-4 w-full flex-nowrap overflow-x-auto sm:w-fit">
            <TabsTrigger value="geral">
              <ListChecks className="size-3.5" />
              Geral
            </TabsTrigger>
            <TabsTrigger value="cursos">
              <GraduationCap className="size-3.5" />
              Cursos
            </TabsTrigger>
            <TabsTrigger value="prazos">
              <CalendarClock className="size-3.5" />
              Prazos &amp; Atrasos
            </TabsTrigger>
            <TabsTrigger value="orientadores">
              <GraduationCap className="size-3.5" />
              Orientadores
            </TabsTrigger>
            <TabsTrigger value="convenios">
              <Building2 className="size-3.5" />
              Convênios
            </TabsTrigger>
            <TabsTrigger value="plano">
              <ListChecks className="size-3.5" />
              Plano de Atividades
            </TabsTrigger>
            <TabsTrigger value="periodo">
              <Clock className="size-3.5" />
              Por Período
            </TabsTrigger>
            <TabsTrigger value="cargas">
              <BarChart3 className="size-3.5" />
              Carga Horária
            </TabsTrigger>
          </TabsList>

          <p className="text-muted-foreground mb-4 max-w-4xl text-sm">{TAB_DESCRIPTIONS[tab]}</p>

          <TabsContent className="mt-0 space-y-6" value="geral">
            <FadeIn delay={15} direction="up" duration={300}>
              <EstagiosGeral estagios={estagios} onRefresh={refetch} refreshing={refetching} />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="cursos">
            <FadeIn delay={30} direction="up" duration={300}>
              <EstagiosCursos estagios={estagios} onRefresh={refetch} refreshing={refetching} />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="prazos">
            <FadeIn delay={45} direction="up" duration={300}>
              <EstagiosPrazos estagios={estagios} onRefresh={refetch} refreshing={refetching} />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="orientadores">
            <FadeIn delay={60} direction="up" duration={300}>
              <EstagiosOrientadores
                estagios={estagios}
                onRefresh={refetch}
                refreshing={refetching}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="convenios">
            <FadeIn delay={75} direction="up" duration={300}>
              <EstagiosConvenios estagios={estagios} onRefresh={refetch} refreshing={refetching} />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="plano">
            <FadeIn delay={90} direction="up" duration={300}>
              <EstagiosPlanoAtividades
                estagios={estagios}
                onRefresh={refetch}
                refreshing={refetching}
              />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="periodo">
            <FadeIn delay={105} direction="up" duration={300}>
              <EstagiosPeriodo estagios={estagios} onRefresh={refetch} refreshing={refetching} />
            </FadeIn>
          </TabsContent>

          <TabsContent className="mt-0 space-y-6" value="cargas">
            <FadeIn delay={120} direction="up" duration={300}>
              <EstagiosCargas estagios={estagios} onRefresh={refetch} refreshing={refetching} />
            </FadeIn>
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
