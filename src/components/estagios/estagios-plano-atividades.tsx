'use client'

import { Calendar, CalendarClock, CheckCircle2, ClipboardList, FileQuestion } from 'lucide-react'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ApiEstagioDTO as Estagio } from '@/types/api'

import { SituacaoEstagioBadge } from '@/components/estagios/situacao-estagio-badge'
import { ObservationCard } from '@/components/observation-card'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { ImportEmptyState } from '@/components/ui/import-empty-state'
import { StatsCard } from '@/components/ui/stats-card'
import { useEstagiosFiltros } from '@/hooks/use-estagios-filtros'
import { useExport } from '@/hooks/use-export'
import {
  getRotuloPrazo,
  identificadorCurso,
  textoEstagiosForaPlanosPendentes,
  tipoIgnoradoOrientadoresConvenios,
} from '@/lib/estagios'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { formatPercent } from '@/lib/utils'

interface EstagiosPlanoAtividadesProps {
  estagios: Estagio[]
  onRefresh: () => Promise<void>
  refreshing: boolean
}

/**
 * Aba "Plano de Atividades": pendências do lançamento do plano de
 * atividades avaliação (campo "Sim"/"Não" do relatório).
 */
export function EstagiosPlanoAtividades({
  estagios,
  onRefresh,
  refreshing,
}: EstagiosPlanoAtividadesProps) {
  const {
    ano,
    anoOptions,
    curso,
    cursoOptions,
    filteredEstagios,
    hasActiveFilters,
    limpar,
    opcoesCascata,
    prazo,
    setAno,
    setCurso,
    setPrazo,
    setSituacao,
    setTipo,
    situacao,
    tipo,
  } = useEstagiosFiltros({ comFiltroAno: true, estagios })

  // Equiparações e convalidações aparecem nesta aba, mas não são acompanhadas
  // por plano de atividades: ficam fora das pendências (ver ObservationCard)
  const tiposIgnorados = useMemo(() => {
    const ignorados = filteredEstagios.filter((e) => tipoIgnoradoOrientadoresConvenios(e.tipo))
    return {
      pendentes: ignorados.filter((e) => e.planoAtividades === false).length,
      total: ignorados.length,
    }
  }, [filteredEstagios])

  const lancados = useMemo(
    () => filteredEstagios.filter((e) => e.planoAtividades === true),
    [filteredEstagios],
  )
  const pendentes = useMemo(
    () =>
      filteredEstagios
        .filter((e) => e.planoAtividades === false && !tipoIgnoradoOrientadoresConvenios(e.tipo))
        .sort((a, b) => (a.estudanteNome ?? '').localeCompare(b.estudanteNome ?? '', 'pt-BR')),
    [filteredEstagios],
  )
  const naoInformados = useMemo(
    () => filteredEstagios.filter((e) => e.planoAtividades == null),
    [filteredEstagios],
  )

  // Pendências graves: plano não lançado + atraso de prazo
  const pendentesAtrasados = useMemo(
    () => pendentes.filter((e) => getRotuloPrazo(e) === 'Atrasado'),
    [pendentes],
  )

  // Base dos percentuais dos cards: total filtrado sem equiparações e
  // convalidações (que não entram nas pendências)
  const totalConsiderado = filteredEstagios.length - tiposIgnorados.total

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
      accessorKey: 'situacao',
      cell: (row) => <SituacaoEstagioBadge situacao={row.situacao} />,
      exportAccessor: (row) => row.situacao,
      header: 'Situação',
      sortable: true,
      sortValue: (row) => row.situacao,
      tooltip: 'Situação do estágio no relatório',
    },
    {
      accessorKey: 'prazo',
      cell: (row) => <PrazoBadgeInline estagio={row} />,
      exportAccessor: (row) => getRotuloPrazo(row),
      header: 'Prazo',
      sortable: true,
      sortValue: (row) => getRotuloPrazo(row),
      tooltip: 'Status de prazo: Atrasado (previsão vencida), Futuro (início futuro) ou Em dia',
    },
    {
      accessorKey: 'dataInicio',
      cell: (row) => <DateCellInline value={row.dataInicio} />,
      className: 'hidden sm:table-cell text-muted-foreground',
      exportAccessor: (row) => row.dataInicio,
      exportType: 'date',
      header: 'Início',
      sortable: true,
      sortValue: (row) => row.dataInicio,
      tooltip: 'Data de início do estágio',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: pendentes,
    reportKey: 'estagios-plano-atividades',
    title: 'Planos de Atividades Pendentes',
  })

  if (estagios.length === 0 && !refreshing) {
    return (
      <ImportEmptyState
        description="Importe um relatório de estágios para começar."
        icon={ClipboardList}
        tab="estagios"
        title="Nenhum estágio encontrado"
      />
    )
  }

  return (
    <div className="space-y-6">
      <FadeIn>
        <ObservationCard type="info">
          <p>
            Estágios do tipo <strong>Equiparação</strong> e <strong>Convalidação</strong> não são
            acompanhados por plano de atividades e, por isso, <strong>não somam</strong> nas
            contagens de <strong>Pendentes</strong> e de <strong>Pendentes e Atrasados</strong>.
          </p>
          <p>{textoEstagiosForaPlanosPendentes(tiposIgnorados.pendentes)}</p>
        </ObservationCard>
      </FadeIn>

      <FadeIn>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            description={`Lançamentos do relatório · ${formatPercent(lancados.length, totalConsiderado)} do total`}
            icon={CheckCircle2}
            title="Lançados"
            tooltip="Estágios com plano de atividades = “Sim” no relatório"
            value={lancados.length}
            variant="emerald"
          />
          <StatsCard
            description={`Pendências do relatório · ${formatPercent(pendentes.length, totalConsiderado)} do total`}
            icon={ClipboardList}
            title="Pendentes"
            tooltip="Estágios com plano de atividades = “Não” no relatório (equiparação e convalidação não somam)"
            value={pendentes.length}
            variant="amber"
          />
          <StatsCard
            description={`Pendências em atraso · ${formatPercent(pendentesAtrasados.length, totalConsiderado)} do total`}
            icon={CalendarClock}
            title="Pendentes e Atrasados"
            tooltip="Estágios com plano de atividades “Não” em atraso de encerramento (equiparação e convalidação não somam)"
            value={pendentesAtrasados.length}
            variant="red"
          />
          <StatsCard
            description={`Sem informação no relatório · ${formatPercent(naoInformados.length, totalConsiderado)} do total`}
            icon={FileQuestion}
            title="Não Informados"
            tooltip="Estágios sem o campo plano de atividades preenchido na origem"
            value={naoInformados.length}
          />
        </div>
      </FadeIn>

      <FadeIn delay={100}>
        <FilterBar
          courseFilter={{ onChange: setCurso, options: cursoOptions, value: curso }}
          customFilters={[
            {
              icon: Calendar,
              label: 'Ano de início',
              onChange: (v) => setAno(v),
              options: [{ label: 'Todos os anos', value: 'all' }, ...anoOptions],
              placeholder: 'todos os anos',
              value: ano,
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
              icon: CheckCircle2,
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
          hasActiveFilters={hasActiveFilters}
          onClear={limpar}
        />
      </FadeIn>

      <FadeIn delay={150}>
        <div className="flex items-center justify-end">
          <ExportButton
            fileName="estagios-plano-atividades"
            loading={exportLoading}
            onExport={handleExport}
            onRefresh={onRefresh}
            refreshing={refreshing}
          />
        </div>
      </FadeIn>

      <FadeIn delay={180}>
        <DataTable
          columns={columns}
          data={pendentes}
          emptyMessage="Nenhuma pendência de plano de atividades para os filtros aplicados."
          keyExtractor={(row) => row.id}
          pageSize={10}
        />
      </FadeIn>
    </div>
  )
}

/** Formata uma data ISO (YYYY-MM-DD) para o padrão pt-BR. */
function DateCellInline({ value }: { value: null | string }) {
  if (!value) return <span className="text-muted-foreground text-xs">—</span>
  const [y, m, d] = value.split('-').map(Number)
  return (
    <span className="text-muted-foreground text-xs">
      {new Date(y, m - 1, d).toLocaleDateString('pt-BR')}
    </span>
  )
}

/** Badge compacto do prazo (duplicado aqui para evitar dependência circular visual). */
function PrazoBadgeInline({ estagio }: { estagio: Estagio }) {
  const rotulo = getRotuloPrazo(estagio)
  const classes =
    rotulo === 'Atrasado'
      ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      : rotulo === 'Futuro'
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${classes}`}
    >
      {rotulo}
    </span>
  )
}
