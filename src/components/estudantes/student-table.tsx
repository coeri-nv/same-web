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
import { dynamicRoutes } from '@/config/routes'
import { getStudentCourses } from '@/lib/utils'

interface StudentTableProps {
  students: Student[]
}

const PAGE_SIZE = 10

export function StudentTable({ students }: StudentTableProps) {
  const [page, setPage] = useState(0)
  const totalPages = Math.ceil(students.length / PAGE_SIZE)

  const paginatedStudents = useMemo(
    () => students.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [students, page],
  )

  // Reset page when students change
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
              <TableHead className="hidden text-xs md:table-cell">Cursos</TableHead>
              <TableHead className="text-xs">Situação</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Integralização</TableHead>
              <TableHead className="hidden text-xs lg:table-cell">Conclusão Prevista</TableHead>
              <TableHead className="w-15 text-xs">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedStudents.length === 0 ? (
              <TableRow>
                <TableCell className="text-muted-foreground py-10 text-center text-sm" colSpan={7}>
                  Nenhum estudante encontrado.
                </TableCell>
              </TableRow>
            ) : (
              paginatedStudents.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-mono text-xs">{student.matricula}</TableCell>
                  <TableCell className="text-xs font-medium">{student.nome_estudante}</TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-50 truncate text-xs md:table-cell">
                    {getStudentCourses(student)}
                  </TableCell>
                  <TableCell>
                    <SituationBadge situacao={student.situacao} />
                  </TableCell>
                  <TableCell className="hidden min-w-30 sm:table-cell">
                    <IntegralizationBar value={student.integralizacao_porcentagem_disciplinas} />
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden text-xs lg:table-cell">
                    {student.data_provavel_conclusao}
                  </TableCell>
                  <TableCell>
                    <Button asChild className="size-8" size="icon" variant="ghost">
                      <Link href={dynamicRoutes.estudante(student.id)}>
                        <Eye className="size-3.5" />
                        <span className="sr-only">Visualizar</span>
                      </Link>
                    </Button>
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
            Mostrando {page * PAGE_SIZE + 1} a {Math.min((page + 1) * PAGE_SIZE, students.length)}{' '}
            de {students.length} estudantes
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
