'use client'

import { ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import type { Student } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'
import { flattenStudentVinculos } from '@/lib/utils'

interface StudentTableProps {
  students: Student[]
}

const PAGE_SIZE = 10

export function StudentTable({ students }: StudentTableProps) {
  // Flatten students into one row per vínculo
  const rows = useMemo(() => flattenStudentVinculos(students), [students])
  const [page, setPage] = useState(0)
  const totalPages = Math.ceil(rows.length / PAGE_SIZE)

  const paginatedRows = useMemo(
    () => rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [rows, page],
  )

  // Reset page when rows change
  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(0)
    }
  }, [page, totalPages])

  return (
    <div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Matrícula</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
              <TableHead className="text-xs">Situação</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Integralização</TableHead>
              <TableHead className="hidden text-xs lg:table-cell">Conclusão Prevista</TableHead>
              <TableHead className="w-15 text-xs">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <TableCell className="text-muted-foreground py-10 text-center text-sm" colSpan={7}>
                  Nenhum vínculo encontrado.
                </TableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <TableRow key={row.rowKey}>
                  <TableCell className="font-mono text-xs">{row.student.matricula}</TableCell>
                  <TableCell className="text-xs font-medium">
                    {row.student.nome_estudante}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-50 truncate text-xs md:table-cell">
                    {row.vinculo.curso}
                  </TableCell>
                  <TableCell>
                    <SituationBadge situacao={row.vinculo.situacao} />
                  </TableCell>
                  <TableCell className="hidden min-w-30 sm:table-cell">
                    <IntegralizationBar
                      value={row.vinculo.integralizacao_porcentagem_disciplinas}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden text-xs lg:table-cell">
                    {row.vinculo.data_provavel_conclusao}
                  </TableCell>
                  <TableCell>
                    <TooltipProvider delayDuration={300}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button asChild className="size-8" size="icon" variant="ghost">
                            <Link href={dynamicRoutes.estudante(row.student.id)}>
                              <Eye className="size-3.5" />
                              <span className="sr-only">Visualizar perfil do estudante</span>
                            </Link>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Visualizar perfil do estudante</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-muted-foreground text-xs">
            Mostrando {page * PAGE_SIZE + 1} a {Math.min((page + 1) * PAGE_SIZE, rows.length)} de{' '}
            {rows.length} vínculo{rows.length > 1 ? 's' : ''}
          </p>
          <div className="flex items-center gap-2">
            <Button
              className="size-7"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              size="icon"
              variant="outline"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span className="text-muted-foreground min-w-[4ch] text-center text-xs">
              {page + 1}/{totalPages}
            </span>
            <Button
              className="size-7"
              disabled={page === totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              size="icon"
              variant="outline"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
