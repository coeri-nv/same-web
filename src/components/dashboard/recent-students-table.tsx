'use client'

import { ArrowRight, Eye, History } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'

import type { ApiEstudanteDTO as Student } from '@/types/api'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes, routes } from '@/config/routes'
import { flattenStudentVinculos } from '@/lib/utils'

interface RecentStudentsTableProps {
  students: Student[]
}

export function RecentStudentsTable({ students }: RecentStudentsTableProps) {
  const recentRows = useMemo(() => {
    return flattenStudentVinculos(students)
      .filter((row) => row.vinculo.ultimaModificacaoStatus)
      .map((row) => ({
        ...row,
        updatedAt: new Date(row.vinculo.ultimaModificacaoStatus as string),
      }))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 5)
  }, [students])

  if (recentRows.length === 0) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-medium">Últimas Alterações de Situação</CardTitle>
          <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
            <Link href={routes.estudantes}>
              Ver todos
              <ArrowRight className="size-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <EmptyState
            description="Nenhuma alteração de situação registrada até o momento."
            icon={History}
            title="Nenhum dado disponível"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium">Últimas Alterações de Situação</CardTitle>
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
              <TableHead className="text-xs">Aluno</TableHead>
              <TableHead className="text-xs">Curso</TableHead>
              <TableHead className="text-xs">Situação</TableHead>
              <TableHead className="text-xs">Integralização</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentRows.map((row) => (
              <TableRow key={row.rowKey}>
                <TableCell>
                  <p className="text-xs font-medium">{row.student.nome}</p>
                  <p className="text-muted-foreground text-[10px]">{row.vinculo.codigoMatricula}</p>
                </TableCell>
                <TableCell className="text-muted-foreground max-w-50 truncate text-xs">
                  {row.vinculo.curso.nome}
                </TableCell>
                <TableCell>
                  <SituationBadge situacao={row.vinculo.situacao} />
                </TableCell>
                <TableCell className="min-w-25">
                  <IntegralizationBar
                    value={row.vinculo.integralizacaoPorcentagemDisciplinas ?? 0}
                  />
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
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
