'use client'

import {
  Activity,
  Briefcase,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  GraduationCap,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { FiltroCascataCampo } from '@/lib/cascata'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { PrazoEstagioBadge } from '@/components/estagios/prazo-estagio-badge'
import { SituacaoEstagioBadge } from '@/components/estagios/situacao-estagio-badge'
import { TipoEstagioBadge } from '@/components/estagios/tipo-estagio-badge'
import { DataTable } from '@/components/ui/data-table'
import { ErrorBanner } from '@/components/ui/error-banner'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { StatsCard } from '@/components/ui/stats-card'
import { useApiEstagios } from '@/hooks/use-api-estagios'
import { useExport } from '@/hooks/use-export'
import { useFiltrosCascata } from '@/hooks/use-filtros-cascata'
import { getRotuloPrazo } from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercent } from '@/lib/utils'

interface EstagiosContentProps {
  /** Initial estágios data fetched from the server */
  estagios: Estagio[]
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
}

export function EstagiosContent({ estagios: initialEstagios, initialError }: EstagiosContentProps) {
  const {
    error,
    errorDetails,
    errorMessage,
    estagios,
    loading: refetching,
    refetch,
  } = useApiEstagios({ initialError, initialEstagios })

  const [nome, setNome] = useQueryState('nome', parseAsString.withDefault(''))
  const [curso, setCurso] = useQueryState('curso', parseAsString.withDefault('all'))
  const [situacao, setSituacao] = useQueryState('situacao', parseAsString.withDefault('all'))
  const [tipo, setTipo] = useQueryState('tipo', parseAsString.withDefault('all'))
  const [prazo, setPrazo] = useQueryState('prazo', parseAsString.withDefault('all'))

  // Rótulo do curso para filtros/células: prefere o nome; cai para o código
  // quando o snapshot só tiver o código — e "—" quando ambos estiverem vazios
  function cursoLabel(estagio: Estagio): string {
    return estagio.cursoNome ?? estagio.cursoCodigo ?? '—'
  }

  // Filtros em cascata: o curso é o filtro-mestre (lista completa, nunca
  // sanitizado); prazo, situação e tipo mostram apenas valores que coexistem
  // com a combinação atual, evitando combinações vazias.
  const campos = useMemo<Array<FiltroCascataCampo<Estagio>>>(
    () => [
      { getValue: cursoLabel, key: 'curso' },
      { getValue: getRotuloPrazo, key: 'prazo' },
      { getValue: (row) => row.situacao, key: 'situacao' },
      { getValue: (row) => row.tipo, key: 'tipo' },
    ],
    [],
  )

  const filtros = useMemo(() => ({ curso, prazo, situacao, tipo }), [curso, prazo, situacao, tipo])

  const setters = useMemo(
    () => ({ curso: setCurso, prazo: setPrazo, situacao: setSituacao, tipo: setTipo }),
    [setCurso, setPrazo, setSituacao, setTipo],
  )

  const opcoesCascata = useFiltrosCascata({
    campos,
    camposImutaveis: ['curso'],
    filtros,
    registros: estagios,
    setters,
  })

  // Opções do filtro-mestre curso (lista completa, derivada de todos os estágios)
  const cursoOptions = useMemo(() => {
    const cursoSet = new Set(estagios.map(cursoLabel))
    return [
      { label: 'Todos os cursos', value: 'all' },
      ...[...cursoSet]
        .filter((c) => c !== '—')
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((c) => ({ label: c, value: c })),
    ]
  }, [estagios])

  /** Aplica os filtros do usuário aos estágios */
  const filteredEstagios = useMemo(() => {
    return [...estagios]
      .sort((a, b) => (a.estudanteNome ?? '').localeCompare(b.estudanteNome ?? '', 'pt-BR'))
      .filter((estagio) => {
        // Name filter applies to the student
        if (nome && !(estagio.estudanteNome ?? '').toLowerCase().includes(nome.toLowerCase()))
          return false
        // Course filter applies to the snapshot course label
        if (curso !== 'all' && cursoLabel(estagio) !== curso) return false
        // Situation filter applies to the estágio situation
        if (situacao !== 'all' && estagio.situacao !== situacao) return false
        // Type filter applies to the estágio type
        if (tipo !== 'all' && estagio.tipo !== tipo) return false
        // Deadline filter applies to the derived prazo (Em dia/Atrasado/Futuro)
        if (prazo !== 'all' && getRotuloPrazo(estagio) !== prazo) return false
        return true
      })
  }, [estagios, curso, nome, prazo, situacao, tipo])

  // Compute stats from the filtered (visible) rows only
  const stats = useMemo(() => {
    const total = filteredEstagios.length
    let emAndamento = 0
    let finalizados = 0
    let obrigatorios = 0
    let atrasados = 0
    let futuros = 0
    let cargaTotal = 0
    let cargaComDados = 0

    for (const estagio of filteredEstagios) {
      if (estagio.dataFechamento) finalizados++
      else emAndamento++

      if (estagio.tipo === 'Obrigatório') obrigatorios++

      const rotuloPrazo = getRotuloPrazo(estagio)
      if (rotuloPrazo === 'Atrasado') atrasados++
      else if (rotuloPrazo === 'Futuro') futuros++

      if (estagio.cargaHoraria != null) {
        cargaTotal += estagio.cargaHoraria
        cargaComDados++
      }
    }

    const cargaMedia = cargaComDados > 0 ? Math.round(cargaTotal / cargaComDados) : null

    return {
      atrasados,
      cargaMedia,
      emAndamento,
      finalizados,
      futuros,
      obrigatorios,
      total,
    }
  }, [filteredEstagios])

  const columns: Column<Estagio>[] = [
    {
      accessorKey: 'estudanteNome',
      cell: (row) => <span className="text-xs font-medium">{row.estudanteNome ?? '—'}</span>,
      exportAccessor: (row) => row.estudanteNome,
      header: 'Aluno',
      sortable: true,
      sortValue: (row) => row.estudanteNome ?? '',
      tooltip: 'Nome do estudante no relatório de estágios',
    },
    {
      accessorKey: 'codigoExterno',
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">{row.codigoExterno}</span>
      ),
      className: 'hidden xl:table-cell',
      exportAccessor: (row) => row.codigoExterno,
      exportType: 'number',
      header: 'ID Relatório',
      sortable: true,
      sortValue: (row) => row.codigoExterno,
      tooltip: 'ID externo do estágio no relatório de origem (identificador do registro)',
    },
    {
      accessorKey: 'cursoNome',
      cell: (row) => (
        <span className="text-muted-foreground max-w-50 truncate text-xs">{cursoLabel(row)}</span>
      ),
      className: 'hidden md:table-cell max-w-50 truncate text-muted-foreground',
      exportAccessor: (row) => cursoLabel(row),
      header: 'Curso',
      sortable: true,
      sortValue: (row) => cursoLabel(row),
      tooltip: 'Curso registrado no relatório de estágios',
    },
    {
      accessorKey: 'tipo',
      cell: (row) => <TipoEstagioBadge tipo={row.tipo} />,
      className: 'hidden md:table-cell',
      exportAccessor: (row) => row.tipo,
      header: 'Tipo',
      sortable: true,
      sortValue: (row) => row.tipo,
      tooltip: 'Tipo do estágio (Obrigatório ou Não Obrigatório)',
    },
    {
      accessorKey: 'situacao',
      cell: (row) => <SituacaoEstagioBadge situacao={row.situacao} />,
      exportAccessor: (row) => row.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.situacao,
      tooltip: 'Situação do estágio no relatório (Iniciado, Finalizado, etc.)',
    },
    {
      accessorKey: 'prazo',
      cell: (row) => <PrazoEstagioBadge estagio={row} />,
      exportAccessor: (row) => getRotuloPrazo(row),
      header: 'Prazo',
      sortable: true,
      sortValue: (row) => getRotuloPrazo(row),
      tooltip:
        'Status de prazo: Atrasado (previsão vencida sem fechamento), Futuro (início futuro) ou Em dia',
    },
    {
      accessorKey: 'orientador',
      cell: (row) => (
        <span className="text-muted-foreground max-w-40 truncate text-xs">
          {row.orientador ?? '—'}
        </span>
      ),
      className: 'hidden lg:table-cell max-w-40 truncate text-muted-foreground',
      exportAccessor: (row) => row.orientador,
      header: 'Orientador',
      sortable: true,
      sortValue: (row) => row.orientador ?? '',
      tooltip: 'Nome do orientador registrado no relatório',
    },
    {
      accessorKey: 'convenio',
      cell: (row) => (
        <span
          className="text-muted-foreground max-w-56 truncate text-xs"
          title={row.convenio ?? undefined}
        >
          {row.convenio ?? '—'}
        </span>
      ),
      className: 'hidden 2xl:table-cell max-w-56 truncate text-muted-foreground',
      exportAccessor: (row) => row.convenio,
      header: 'Convênio',
      sortable: true,
      sortValue: (row) => row.convenio ?? '',
      tooltip: 'Convênio do estágio (opcional)',
    },
    {
      accessorKey: 'cargaHoraria',
      cell: (row) => (
        <span className="text-muted-foreground text-xs tabular-nums">
          {row.cargaHoraria != null ? `${row.cargaHoraria}h` : '—'}
        </span>
      ),
      className: 'hidden sm:table-cell text-muted-foreground',
      exportAccessor: (row) => row.cargaHoraria,
      exportType: 'number',
      header: 'Carga Horária',
      sortable: true,
      sortValue: (row) => row.cargaHoraria ?? Number.POSITIVE_INFINITY,
      tooltip: 'Carga horária do estágio (horas)',
    },
    {
      accessorKey: 'dataInicio',
      cell: (row) => <DateCell value={row.dataInicio} />,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportAccessor: (row) => row.dataInicio,
      exportType: 'date',
      header: 'Início',
      sortable: true,
      sortValue: (row) => row.dataInicio,
      tooltip: 'Data de início do estágio',
    },
    {
      accessorKey: 'dataPrevisaoEncerramento',
      cell: (row) => <DateCell value={row.dataPrevisaoEncerramento} />,
      className: 'hidden lg:table-cell text-muted-foreground',
      exportAccessor: (row) => row.dataPrevisaoEncerramento,
      exportType: 'date',
      header: 'Previsão Encerr.',
      sortable: true,
      sortValue: (row) => row.dataPrevisaoEncerramento ?? '',
      tooltip: 'Data prevista para o encerramento do estágio',
    },
    {
      accessorKey: 'dataFechamento',
      cell: (row) => <DateCell value={row.dataFechamento} />,
      className: 'hidden lg:table-cell text-muted-foreground',
      exportAccessor: (row) => row.dataFechamento,
      exportType: 'date',
      header: 'Fechamento',
      sortable: true,
      sortValue: (row) => row.dataFechamento ?? '',
      tooltip: 'Data de fechamento efetivo do estágio (vazia = ainda em andamento)',
    },
    {
      accessorKey: 'planoAtividades',
      cell: (row) => <PlanoAtividadesBadge value={row.planoAtividades} />,
      className: 'hidden xl:table-cell',
      exportAccessor: (row) =>
        row.planoAtividades === null ? '' : row.planoAtividades ? 'Sim' : 'Não',
      header: 'Plano Ativ.',
      sortable: true,
      sortValue: (row) =>
        row.planoAtividades === true ? 2 : row.planoAtividades === false ? 1 : 0,
      tooltip: 'Lançamento do plano de atividades avaliação ("Sim" do relatório)',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredEstagios,
    reportKey: 'estagios',
    title: 'Estágios',
  })

  if (estagios.length === 0 && !error) {
    return (
      <div className="space-y-6">
        <PageHeader
          description="Listagem completa de estágios a partir do relatório de estágios"
          title="Estágios"
        />
        <ImportEmptyState
          description="Importe um relatório de estágios para começar."
          icon={Briefcase}
          tab="estagios"
          title="Nenhum estágio encontrado"
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        description="Listagem completa de estágios a partir do relatório de estágios"
        title="Estágios"
      />

      {/* Error banner */}
      {error && (
        <ErrorBanner
          error={errorDetails}
          loading={refetching}
          message={!errorDetails ? errorMessage : undefined}
          onRetry={refetch}
        />
      )}

      {/* Stats cards */}
      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <StatsCard
            description={`${formatNumber(stats.total)} estágio${stats.total !== 1 ? 's' : ''} registrado${stats.total !== 1 ? 's' : ''}`}
            icon={Briefcase}
            title="Total de Estágios"
            tooltip="Quantidade de estágios importados do relatório"
            value={stats.total}
            variant="blue"
          />
          <StatsCard
            description={`${formatPercent(stats.emAndamento, stats.total)} dos estágios`}
            icon={Activity}
            title="Em Andamento"
            tooltip="Estágios ainda sem data de fechamento"
            value={stats.emAndamento}
            variant="amber"
          />
          <StatsCard
            description={`${formatPercent(stats.finalizados, stats.total)} dos estágios`}
            icon={CheckCircle2}
            title="Finalizados"
            tooltip="Estágios com data de fechamento registrada"
            value={stats.finalizados}
            variant="emerald"
          />
          <StatsCard
            description={`${formatPercent(stats.atrasados, stats.total)} dos estágios`}
            icon={CalendarClock}
            title="Atrasados"
            tooltip="Estágios em andamento com a previsão de encerramento vencida"
            value={stats.atrasados}
            variant="red"
          />
          <StatsCard
            description={`${formatPercent(stats.futuros, stats.total)} dos estágios`}
            icon={CalendarPlus}
            title="Futuros"
            tooltip="Estágios com data de início no futuro (ainda não começaram)"
            value={stats.futuros}
            variant="blue"
          />
          <StatsCard
            description={`${formatPercent(stats.obrigatorios, stats.total)} dos estágios`}
            icon={GraduationCap}
            title="Obrigatórios"
            tooltip="Estágios do tipo Obrigatório"
            value={stats.obrigatorios}
            variant="violet"
          />
          <StatsCard
            icon={Clock}
            title="Carga Horária Média"
            tooltip="Carga horária média dos estágios que informam o campo"
            value={stats.cargaMedia != null ? `${stats.cargaMedia}h` : '—'}
          />
        </div>
      </FadeIn>

      <FadeIn>
        <FilterBar
          customFilters={[
            {
              icon: GraduationCap,
              label: 'Curso',
              onChange: (v) => setCurso(v),
              options: cursoOptions,
              placeholder: 'todos os cursos',
              value: curso,
            },
            {
              icon: CalendarClock,
              label: 'Prazo',
              onChange: (v) => setPrazo(v),
              options: [
                { label: 'Todos os prazos', value: 'all' },
                { label: 'Em dia', value: 'Em dia' },
                { label: 'Atrasado', value: 'Atrasado' },
                { label: 'Futuro', value: 'Futuro' },
              ],
              placeholder: 'todos os prazos',
              value: prazo,
            },
            {
              icon: Activity,
              label: 'Situação',
              onChange: (v) => setSituacao(v),
              options: [{ label: 'Todas as situações', value: 'all' }, ...opcoesCascata.situacao],
              placeholder: 'todas as situações',
              value: situacao,
            },
            {
              label: 'Tipo',
              onChange: (v) => setTipo(v),
              options: [{ label: 'Todos os tipos', value: 'all' }, ...opcoesCascata.tipo],
              placeholder: 'todos os tipos',
              value: tipo,
            },
          ]}
          hasActiveFilters={
            nome !== '' ||
            curso !== 'all' ||
            prazo !== 'all' ||
            situacao !== 'all' ||
            tipo !== 'all'
          }
          nameFilter={{ onChange: (v) => setNome(v), value: nome }}
          onClear={() => {
            setCurso('all')
            setNome('')
            setPrazo('all')
            setSituacao('all')
            setTipo('all')
          }}
        />
      </FadeIn>

      <FadeIn>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={refetch}
            refreshing={refetching}
          />
        </div>
      </FadeIn>

      <FadeIn>
        <DataTable
          columns={columns}
          data={filteredEstagios}
          emptyMessage={
            estagios.length === 0
              ? 'Nenhum estágio encontrado. Importe um relatório de estágios para começar.'
              : 'Nenhum resultado para os filtros aplicados.'
          }
          keyExtractor={(row) => row.id}
        />
      </FadeIn>
    </div>
  )
}

/** Célula padrão para datas do relatório. */
function DateCell({ value }: { value: null | string }) {
  if (!value) {
    return <span className="text-muted-foreground text-xs">—</span>
  }
  return <span className="text-muted-foreground text-xs">{formatDateBR(value)}</span>
}

/** Formata uma data ISO (YYYY-MM-DD) para o padrão pt-BR. */
function formatDateBR(value: string): string {
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('pt-BR')
}

/**
 * Badge do lançamento do plano de atividades avaliação ("Sim" do relatório).
 */
function PlanoAtividadesBadge({ value }: { value: boolean | null }) {
  if (value === null) {
    return <span className="text-muted-foreground text-xs">—</span>
  }
  return (
    <span
      className={
        value
          ? 'inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
          : 'inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800/50 dark:text-gray-300'
      }
    >
      {value ? 'Sim' : 'Não'}
    </span>
  )
}
