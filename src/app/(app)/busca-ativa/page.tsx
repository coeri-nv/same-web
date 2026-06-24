'use client'

import { AlertTriangle, Bell, GraduationCap, TrendingDown } from 'lucide-react'
import { useMemo } from 'react'

import type { AlertaNivel } from '@/types'

import { IntegralizationBar } from '@/components/students/integralization-bar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { alertasEstudantes, students } from '@/lib/mocks/students'

const nivelStyles: Record<AlertaNivel, string> = {
  Alto: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800',
  Baixo:
    'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800',
  Médio:
    'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800',
}

export default function BuscaAtivaPage() {
  const alertasComEstudantes = useMemo(
    () =>
      alertasEstudantes.map((alerta) => ({
        ...alerta,
        student: students.find((s) => s.id === alerta.studentId),
      })),
    [],
  )

  const stats = useMemo(() => {
    const estudantesEmAtencao = new Set(alertasEstudantes.map((a) => a.studentId)).size
    const integralizacaoBaixa = new Set(
      alertasEstudantes
        .filter((a) => a.motivo === 'Integralização abaixo de 50%')
        .map((a) => a.studentId),
    ).size
    const possiveisConcluintes = new Set(
      alertasEstudantes
        .filter((a) => a.motivo === 'Possível concluinte - próximo semestre')
        .map((a) => a.studentId),
    ).size

    return { estudantesEmAtencao, integralizacaoBaixa, possiveisConcluintes }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Busca Ativa</h2>
        <p className="text-muted-foreground text-sm">
          Acompanhamento de estudantes em situação de atenção pela CEREL
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Estudantes em Atenção
            </CardTitle>
            <Bell className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{stats.estudantesEmAtencao}</div>
            <p className="text-muted-foreground text-[11px]">estudantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Integralização Baixa
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">{stats.integralizacaoBaixa}</div>
            <p className="text-muted-foreground text-[11px]">estudantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Possíveis Concluintes
            </CardTitle>
            <GraduationCap className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{stats.possiveisConcluintes}</div>
            <p className="text-muted-foreground text-[11px]">estudantes</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Alertas e Ocorrências</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Aluno</TableHead>
                <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
                <TableHead className="text-xs">Integralização</TableHead>
                <TableHead className="text-xs">Motivo do Alerta</TableHead>
                <TableHead className="w-20 text-xs">Nível</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alertasComEstudantes.length === 0 ? (
                <TableRow>
                  <TableCell
                    className="text-muted-foreground py-10 text-center text-sm"
                    colSpan={5}
                  >
                    Nenhum alerta registrado.
                  </TableCell>
                </TableRow>
              ) : (
                alertasComEstudantes.map((alerta, index) => (
                  <TableRow key={`${alerta.studentId}-${index}`}>
                    <TableCell className="text-xs font-medium">
                      {alerta.student?.nome_estudante || 'Desconhecido'}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden max-w-35 truncate text-xs md:table-cell">
                      {alerta.student?.curso || '-'}
                    </TableCell>
                    <TableCell className="min-w-30">
                      {alerta.student && (
                        <IntegralizationBar
                          value={alerta.student.integralizacao_porcentagem_disciplinas}
                        />
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-50 text-xs">
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        {alerta.motivo}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge className={nivelStyles[alerta.nivel]} variant="outline">
                        {alerta.nivel}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
