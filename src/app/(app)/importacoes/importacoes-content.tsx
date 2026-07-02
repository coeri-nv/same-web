'use client'

import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  ListFilter,
  Loader2,
  Upload,
} from 'lucide-react'
import { parseAsString, useQueryState } from 'nuqs'
import { useMemo } from 'react'

import type { Column } from '@/components/ui/data-table'
import type { ImportRecord } from '@/types'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/ui/data-table'
import { ExportButton } from '@/components/ui/export-button'
import { FadeIn } from '@/components/ui/fade-in'
import { FilterBar } from '@/components/ui/filter-bar'
import { PageHeader } from '@/components/ui/page-header'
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
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Upload de Arquivo</CardTitle>
            <CardDescription className="text-xs">
              Arraste um arquivo .xlsx ou clique para selecionar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-muted-foreground/25 bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors">
              <div className="bg-primary/10 mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                <Upload className="text-primary h-6 w-6" />
              </div>
              <p className="mb-1 text-sm font-medium">Arraste seu arquivo aqui</p>
              <p className="text-muted-foreground mb-4 text-xs">
                Formatos aceitos: .xlsx, .xls, .csv
              </p>
              <Button className="gap-2 text-xs" disabled size="sm" variant="outline">
                <FileSpreadsheet className="size-3.5" />
                Selecionar Arquivo
              </Button>
              <p className="text-muted-foreground mt-3 text-[10px]">
                A funcionalidade de upload estará disponível após integração com o backend.
              </p>
            </div>
          </CardContent>
        </Card>
      </FadeIn>

      <FadeIn delay={100}>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Histórico de Importações</CardTitle>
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
