'use client'

import type { ReactNode } from 'react'

import { ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export interface Column<T> {
  accessorKey: keyof T | string
  cell?: (row: T) => ReactNode
  className?: string
  /**
   * Optional function to extract a value for export (Date values become real
   * Excel dates). Falls back to resolving accessorKey via dot-notation if not
   * provided.
   */
  exportAccessor?: (row: T) => Date | null | number | string | undefined
  /**
   * Optional display format hint for export.
   * - 'percentage': shows as "35%"
   */
  exportFormat?: 'percentage'
  /**
   * Optional value type hint for export formatting (dates, numbers).
   */
  exportType?: 'date' | 'number' | 'string'
  header: string
  headerClassName?: string
  sortable?: boolean
  /**
   * Optional sort value function for nested/derived accessor keys.
   * If not provided, the DataTable will attempt a simple flat property lookup.
   */
  sortValue?: (row: T) => number | string
  /**
   * Optional tooltip text shown on hover over the column header.
   */
  tooltip?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  emptyMessage?: string
  keyExtractor: (row: T) => number | string
  /** Whether the data is currently loading from a remote source */
  loading?: boolean
  pageSize?: number
  pageSizeOptions?: number[]
}

export function DataTable<T>({
  columns,
  data,
  emptyMessage = 'Nenhum registro encontrado.',
  keyExtractor,
  loading = false,
  pageSize: defaultPageSize = 10,
  pageSizeOptions = [10, 20, 50, 100, 200],
}: DataTableProps<T>) {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [sortKey, setSortKey] = useState<null | string>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const sortedData = useMemo(() => {
    if (!sortKey) return data

    return [...data].sort((a, b) => {
      const column = columns.find((c) => String(c.accessorKey) === sortKey)

      // Use sortValue function if provided (for nested/derived accessor keys)
      if (column?.sortValue) {
        const aVal = column.sortValue(a)
        const bVal = column.sortValue(b)
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
        }
        const cmp = String(aVal).localeCompare(String(bVal), 'pt-BR')
        return sortDirection === 'asc' ? cmp : -cmp
      }

      // Simple flat property lookup as fallback
      const sortKeyStr = String(sortKey)
      const rawA = (a as Record<string, unknown>)[sortKeyStr]
      const rawB = (b as Record<string, unknown>)[sortKeyStr]

      // Use numeric comparison when both values are numbers (avoids lexicographic bugs)
      if (typeof rawA === 'number' && typeof rawB === 'number') {
        return sortDirection === 'asc' ? rawA - rawB : rawB - rawA
      }

      const aVal = String(rawA ?? '')
      const bVal = String(rawB ?? '')
      const cmp = aVal.localeCompare(bVal, 'pt-BR')
      return sortDirection === 'asc' ? cmp : -cmp
    })
  }, [data, columns, sortKey, sortDirection])

  // O Select precisa de uma opção para o valor atual; sem isso o trigger fica
  // vazio quando `pageSize` não está em `pageSizeOptions` (ex.: pageSize=6).
  const pageSizeChoices = useMemo(
    () => [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b),
    [pageSize, pageSizeOptions],
  )

  const totalPages = Math.ceil(sortedData.length / pageSize)

  const paginatedData = useMemo(
    () => sortedData.slice(page * pageSize, (page + 1) * pageSize),
    [sortedData, page, pageSize],
  )

  // Reset page when data changes
  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(0)
    }
  }, [page, totalPages])

  function handleSort(columnKey: string) {
    if (sortKey === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(columnKey)
      setSortDirection('asc')
    }
  }

  return (
    <div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead
                  className={cn('text-xs', col.headerClassName)}
                  key={String(col.accessorKey)}
                >
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div
                          className={cn(
                            'flex items-center gap-1',
                            col.sortable && 'cursor-pointer',
                          )}
                          onClick={() => col.sortable && handleSort(String(col.accessorKey))}
                        >
                          {col.header}
                          {col.sortable && (
                            <span className="text-muted-foreground inline-flex">
                              {sortKey === String(col.accessorKey) ? (
                                sortDirection === 'asc' ? (
                                  <ChevronUp className="size-3" />
                                ) : (
                                  <ChevronDown className="size-3" />
                                )
                              ) : (
                                <ChevronsUpDown className="size-3 opacity-40" />
                              )}
                            </span>
                          )}
                        </div>
                      </TooltipTrigger>
                      <TooltipContent className="text-xs" side="top">
                        {col.tooltip
                          ? col.tooltip
                          : col.sortable
                            ? sortKey === String(col.accessorKey)
                              ? `Ordenado por ${col.header} (${sortDirection === 'asc' ? 'crescente' : 'decrescente'})`
                              : `Clique para ordenar por ${col.header}`
                            : col.header}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <>
                {Array.from({ length: 5 }).map((_, rowIdx) => (
                  <TableRow key={`skeleton-${rowIdx}`}>
                    {columns.map((col) => (
                      <TableCell
                        className={cn('py-3', col.className)}
                        key={String(col.accessorKey)}
                      >
                        <div className="bg-muted h-3.5 w-full animate-pulse rounded" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </>
            ) : paginatedData.length === 0 ? (
              <TableRow>
                <TableCell
                  className="text-muted-foreground py-10 text-center text-sm"
                  colSpan={columns.length}
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((row) => (
                <TableRow key={keyExtractor(row)}>
                  {columns.map((col) => (
                    <TableCell
                      className={cn('text-xs', col.className)}
                      key={String(col.accessorKey)}
                    >
                      {col.cell
                        ? col.cell(row)
                        : String((row as Record<string, unknown>)[String(col.accessorKey)] ?? '')}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-muted-foreground text-xs">
            Mostrando {page * pageSize + 1} a {Math.min((page + 1) * pageSize, sortedData.length)}{' '}
            de {sortedData.length} registro
            {sortedData.length !== 1 ? 's' : ''}
          </p>
          <div className="flex items-center gap-3">
            {pageSizeChoices.length > 1 && (
              <div className="flex items-center gap-2">
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-muted-foreground text-xs">Por página:</span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Quantidade de registros exibidos por página
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <Select
                  onValueChange={(v) => {
                    setPageSize(Number(v))
                    setPage(0)
                  }}
                  value={String(pageSize)}
                >
                  <SelectTrigger className="h-7 w-20 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pageSizeChoices.map((opt) => (
                      <SelectItem className="text-xs" key={opt} value={String(opt)}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex items-center gap-2">
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="size-7"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      size="icon"
                      variant="outline"
                    >
                      <ChevronLeft className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="text-xs" side="top">
                    Página anterior
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <span className="text-muted-foreground min-w-[4ch] text-center text-xs tabular-nums">
                {page + 1}/{totalPages}
              </span>
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="size-7"
                      disabled={page === totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      size="icon"
                      variant="outline"
                    >
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="text-xs" side="top">
                    Próxima página
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
