'use client'

import {
  Activity,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  GraduationCap,
  ListChecks,
  Tag,
} from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { PrazoEstagioBadge } from '@/components/estagios/prazo-estagio-badge'
import { SituacaoEstagioBadge } from '@/components/estagios/situacao-estagio-badge'
import { TipoEstagioBadge } from '@/components/estagios/tipo-estagio-badge'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useEstagiosFiltros } from '@/hooks/use-estagios-filtros'
import { useExport } from '@/hooks/use-export'
import {
  getPrazoEstagio,
  getRotuloPrazo,
  identificadorCurso,
  PRAZO_FILTER_OPTIONS,
} from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatNumber, formatPercent } from '@/lib/utils'

interface EstagiosGeralProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

/** Aba "Geral": panorama da página — cards, filtros e tabela completa. */
export function EstagiosGeral({ estagios, onRefresh, refreshing }: EstagiosGeralProps) {
  const {
    ano,
    anoOptions,
    curso,
    cursoOptions,
    filteredEstagios,
    hasActiveFilters,
    limpar,
    nome,
    opcoesCascata,
    orientador,
    prazo,
    setAno,
    setCurso,
    setNome,
    setOrientador,
    setPrazo,
    setSituacao,
    setTipo,
    situacao,
    tipo,
  } = useEstagiosFiltros({ comFiltroAno: true, estagios })

  // Tabela ordenada por nome do estudante
  const sortedEstagios = useMemo(
    () =>
      [...filteredEstagios].sort((a, b) =>
        (a.estudanteNome ?? '').localeCompare(b.estudanteNome ?? '', 'pt-BR'),
      ),
    [filteredEstagios],
  )

  // Compute stats from the filtered (visible) rows only
  const stats = useMemo(() => {
    const total = sortedEstagios.length
    let emAndamento = 0
    let finalizados = 0
    let naoObrigatorios = 0
    let obrigatorios = 0
    let atrasados = 0
    let futuros = 0
    let cargaTotal = 0
    let cargaComDados = 0

    for (const estagio of sortedEstagios) {
      const prazo = getPrazoEstagio(estagio)

      // Fechado é finalizado (antes de início futuro); futuro é só quem ainda
      // não começou e não tem fechamento — mesma regra do dashboard.
      if (prazo === 'finalizado') finalizados++
      else if (prazo === 'futuro') futuros++
      else emAndamento++

      if (estagio.tipo === 'Obrigatório') obrigatorios++
      else if (estagio.tipo === 'Não Obrigatório') naoObrigatorios++

      if (prazo === 'atrasado') atrasados++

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
      naoObrigatorios,
      obrigatorios,
      total,
    }
  }, [sortedEstagios])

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
        <span className="text-muted-foreground max-w-50 truncate text-xs">
          {identificadorCurso(row)}
        </span>
      ),
      className: 'hidden md:table-cell max-w-50 truncate text-muted-foreground',
      exportAccessor: (row) => identificadorCurso(row),
      header: 'Curso',
      sortable: true,
      sortValue: (row) => identificadorCurso(row),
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
        'Status de prazo: Atrasado (previsão vencida sem fechamento), Finalizado (com data de fechamento), Sem previsão, No prazo ou Futuro (início futuro)',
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
    data: sortedEstagios,
    reportKey: 'estagios',
    title: 'Estágios',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={ListChecks}
        tab="estagios"
        title="Nenhum estágio encontrado"
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            tooltip="Estágios com data de fechamento registrada, no prazo ou com atraso"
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
            variant="blue"
          />
          <StatsCard
            description={`${formatPercent(stats.naoObrigatorios, stats.total)} dos estágios`}
            icon={BookOpen}
            title="Não Obrigatórios"
            tooltip="Estágios do tipo Não Obrigatório"
            value={stats.naoObrigatorios}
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
              allLabel: 'Todos os cursos',
              icon: BookOpen,
              label: 'Curso',
              onChange: (v) => setCurso(v),
              options: cursoOptions,
              placeholder: 'Curso',
              value: curso,
            },
            {
              allLabel: 'Todos os anos',
              icon: Calendar,
              label: 'Ano de início',
              onChange: (v) => setAno(v),
              options: anoOptions,
              placeholder: 'Ano de início',
              value: ano,
            },
            {
              allLabel: 'Todos os prazos',
              icon: CalendarClock,
              label: 'Prazo',
              onChange: (v) => setPrazo(v),
              options: PRAZO_FILTER_OPTIONS,
              placeholder: 'Prazo',
              value: prazo,
            },
            {
              allLabel: 'Todas as situações',
              icon: Activity,
              label: 'Situação',
              onChange: (v) => setSituacao(v),
              options: opcoesCascata.situacao,
              placeholder: 'Situação',
              value: situacao,
            },
            {
              allLabel: 'Todos os tipos',
              icon: Tag,
              label: 'Tipo',
              onChange: (v) => setTipo(v),
              options: opcoesCascata.tipo,
              placeholder: 'Tipo',
              value: tipo,
            },
            {
              allLabel: 'Todos os orientadores',
              icon: GraduationCap,
              label: 'Orientador',
              onChange: (v) => setOrientador(v),
              options: opcoesCascata.orientador,
              placeholder: 'Orientador',
              value: orientador,
            },
          ]}
          hasActiveFilters={hasActiveFilters}
          nameFilter={{ onChange: (v) => setNome(v), value: nome }}
          onClear={limpar}
        />
      </FadeIn>

      <FadeIn>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn>
        <DataTable
          columns={columns}
          data={sortedEstagios}
          emptyMessage="Nenhum resultado para os filtros aplicados."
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
