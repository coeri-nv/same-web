'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'

import type { Student } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { routes } from '@/config/routes'
import { getStudentCourses } from '@/lib/utils'

interface RecentStudentsTableProps {
  students: Student[]
}

export function RecentStudentsTable({ students }: RecentStudentsTableProps) {
  const recentStudents = useMemo(
    () =>
      [...students]
        .sort(
          (a, b) =>
            new Date(b.ultima_modificacao_status).getTime() -
            new Date(a.ultima_modificacao_status).getTime(),
        )
        .slice(0, 5),
    [students],
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium">Últimos Estudantes Atualizados</CardTitle>
        <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
          <Link href={routes.estudantes}>
            Ver todos
            <ArrowRight className="size-3" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Matrícula</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="text-xs">Cursos</TableHead>
              <TableHead className="text-xs">Situação</TableHead>
              <TableHead className="text-xs">Integralização</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentStudents.map((student) => (
              <TableRow key={student.id}>
                <TableCell className="font-mono text-xs">{student.matricula}</TableCell>
                <TableCell className="text-xs font-medium">{student.nome_estudante}</TableCell>
                <TableCell className="text-muted-foreground max-w-50 truncate text-xs">
                  {getStudentCourses(student)}
                </TableCell>
                <TableCell>
                  <SituationBadge situacao={student.situacao} />
                </TableCell>
                <TableCell className="min-w-25">
                  <IntegralizationBar value={student.integralizacao_porcentagem_disciplinas} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
