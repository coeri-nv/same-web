'use client'

import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  History,
  ListFilter,
  Loader2,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ImportRecord } from '@/types'

import { MatriculasImportContent } from '@/components/importacoes/matriculas-import-content'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useExport } from '@/hooks/use-export'
import { columnsToExportColumns } from '@/lib/export/column-helper'
import { importHistory } from '@/lib/mocks/imports'

const statusStyles: Record<string, string> = {
  Concluído: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  'Em andamento': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  Erro: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}

const statusIcons: Record<string, React.ReactNode> = {
  Concluído: <CheckCircle2 className="size-3.5" />,
  'Em andamento': <Loader2 className="size-3.5 animate-spin" />,
  Erro: <AlertCircle className="size-3.5" />,
}

export function ImportacoesContent() {
  const [statusFilter, setStatusFilter] = useQueryState('status', parseAsString.withDefault('all'))
  const [nameFilter, setNameFilter] = useQueryState('nome', parseAsString.withDefault(''))

  const filteredHistory = useMemo(() => {
    let result = importHistory
    if (statusFilter !== 'all') {
      result = result.filter((r) => r.status === statusFilter)
    }
    if (nameFilter) {
      result = result.filter((r) => r.arquivo.toLowerCase().includes(nameFilter.toLowerCase()))
    }
    return result
  }, [statusFilter, nameFilter])

  const columns: Column<ImportRecord>[] = [
    {
      accessorKey: 'arquivo',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="text-muted-foreground size-3.5" />
          <span className="text-xs font-medium">{row.arquivo}</span>
        </div>
      ),
      header: 'Arquivo',
    },
    {
      accessorKey: 'data',
      cell: (row) => {
        // Handle ISO datetime or date-only strings
        const datePart = row.data.split(/[T ]/)[0]
        const [y, m, d] = datePart.split('-').map(Number)
        const date = new Date(y, m - 1, d)
        return (
          <span className="text-muted-foreground text-xs">{date.toLocaleDateString('pt-BR')}</span>
        )
      },
      className: 'text-muted-foreground',
      exportType: 'date',
      header: 'Data',
    },
    {
      accessorKey: 'quantidade_registros',
      className: 'hidden sm:table-cell text-muted-foreground',
      exportAccessor: (row) => row.quantidade_registros,
      exportType: 'number',
      header: 'Registros',
    },
    {
      accessorKey: 'status',
      cell: (row) => (
        <Badge
          className={`flex w-fit items-center gap-1 ${statusStyles[row.status] || ''}`}
          variant="secondary"
        >
          {statusIcons[row.status]}
          {row.status}
        </Badge>
      ),
      header: 'Status',
    },
  ]

  const { handleExport, loading: exportLoading } = useExport({
    columns: columnsToExportColumns(columns),
    data: filteredHistory,
    reportKey: 'importacoes',
    title: 'Importações',
  })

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
          </TabsList>

          <TabsContent className="mt-4 space-y-4" value="matriculas">
            <MatriculasImportContent />
          </TabsContent>
        </Tabs>
      </FadeIn>

      <FadeIn delay={100}>
        <Separator />
      </FadeIn>

      <FadeIn delay={150}>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              <div className="flex items-center gap-2">
                <History className="text-muted-foreground size-4" />
                Histórico de Importações
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <FilterBar
                customFilters={[
                  {
                    icon: ListFilter,
                    label: 'Status',
                    onChange: setStatusFilter,
                    options: [
                      { label: 'Todos os status', value: 'all' },
                      { label: 'Concluído', value: 'Concluído' },
                      { label: 'Em andamento', value: 'Em andamento' },
                      { label: 'Erro', value: 'Erro' },
                    ],
                    placeholder: 'Status',
                    value: statusFilter,
                  },
                ]}
                hasActiveFilters={nameFilter !== '' || statusFilter !== 'all'}
                nameFilter={{ onChange: setNameFilter, value: nameFilter }}
                onClear={() => {
                  setNameFilter('')
                  setStatusFilter('all')
                }}
              />
              <div className="flex items-center justify-end">
                <ExportButton
                  fileName="importacoes"
                  loading={exportLoading}
                  onExport={handleExport}
                />
              </div>

              <DataTable
                columns={columns}
                data={filteredHistory}
                emptyMessage="Nenhuma importação encontrada."
                keyExtractor={(row) => row.id}
                pageSize={5}
                pageSizeOptions={[5, 10, 20]}
              />
            </div>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}
