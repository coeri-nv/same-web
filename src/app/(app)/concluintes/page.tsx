'use client'

import { CalendarCheck, GraduationCap, Trophy } from 'lucide-react'
import { useMemo } from 'react'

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
import { students } from '@/lib/mocks/students'

export default function ConcluintesPage() {
  const concluintes = useMemo(() => students.filter((s) => s.situacao === 'Concluinte'), [])

  const stats = useMemo(() => {
    const total = concluintes.length
    const previstosEsteSemestre = concluintes.filter(
      (s) => s.data_provavel_conclusao >= '2025-06-01' && s.data_provavel_conclusao <= '2025-12-31',
    ).length
    const tccAprovado = concluintes.filter((s) => s.tcc === 'Aprovado').length

    return { previstosEsteSemestre, tccAprovado, total }
  }, [concluintes])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Concluintes</h2>
        <p className="text-muted-foreground text-sm">
          Acompanhamento de estudantes em fase de conclusão
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Total de Concluintes
            </CardTitle>
            <GraduationCap className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{stats.total}</div>
            <p className="text-muted-foreground text-[11px]">estudantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Conclusão Prevista este Semestre
            </CardTitle>
            <CalendarCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{stats.previstosEsteSemestre}</div>
            <p className="text-muted-foreground text-[11px]">estudantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              TCC Aprovado
            </CardTitle>
            <Trophy className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">{stats.tccAprovado}</div>
            <p className="text-muted-foreground text-[11px]">de {stats.total} concluintes</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Lista de Concluintes</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Aluno</TableHead>
                <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
                <TableHead className="text-xs">Integralização</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">TCC</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">Estágio</TableHead>
                <TableHead className="text-xs">Conclusão Prevista</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {concluintes.length === 0 ? (
                <TableRow>
                  <TableCell
                    className="text-muted-foreground py-10 text-center text-sm"
                    colSpan={6}
                  >
                    Nenhum concluinte encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                concluintes.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <div>
                        <p className="text-xs font-medium">{student.nome_estudante}</p>
                        <p className="text-muted-foreground text-[10px]">{student.matricula}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden max-w-35 truncate text-xs md:table-cell">
                      {student.curso}
                    </TableCell>
                    <TableCell className="min-w-30">
                      <IntegralizationBar value={student.integralizacao_porcentagem_disciplinas} />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        className={
                          student.tcc === 'Aprovado'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                        }
                        variant="secondary"
                      >
                        {student.tcc === 'Aprovado' ? '✓ Aprovado' : student.tcc}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        className={
                          student.estagio === 'Concluído'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                        }
                        variant="secondary"
                      >
                        {student.estagio === 'Concluído' ? '✓ Concluído' : student.estagio}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {student.data_provavel_conclusao}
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
