'use client'

import { BarChart3, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { useMemo } from 'react'

import { IntegralizationFaixaChart } from '@/components/charts/integralization-faixa-chart'
import { IntegralizationBar } from '@/components/students/integralization-bar'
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

export default function IntegralizacaoPage() {
  const stats = useMemo(() => {
    const media =
      students.reduce((acc, s) => acc + s.integralizacao_porcentagem_disciplinas, 0) /
      students.length
    const acima75 = students.filter((s) => s.integralizacao_porcentagem_disciplinas >= 75).length
    const entre50e75 = students.filter(
      (s) =>
        s.integralizacao_porcentagem_disciplinas >= 50 &&
        s.integralizacao_porcentagem_disciplinas < 75,
    ).length
    const abaixo50 = students.filter((s) => s.integralizacao_porcentagem_disciplinas < 50).length

    return { abaixo50, acima75, entre50e75, media }
  }, [])

  const sortedStudents = useMemo(
    () =>
      [...students].sort(
        (a, b) =>
          b.integralizacao_porcentagem_disciplinas - a.integralizacao_porcentagem_disciplinas,
      ),
    [],
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Integralização</h2>
        <p className="text-muted-foreground text-sm">
          Acompanhamento do progresso acadêmico dos estudantes
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Média Geral</CardTitle>
            <BarChart3 className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.media.toFixed(1)}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Acima de 75%
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{stats.acima75}</div>
            <p className="text-muted-foreground text-[11px]">
              {((stats.acima75 / students.length) * 100).toFixed(0)}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Entre 50% e 75%
            </CardTitle>
            <Users className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">{stats.entre50e75}</div>
            <p className="text-muted-foreground text-[11px]">
              {((stats.entre50e75 / students.length) * 100).toFixed(0)}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Abaixo de 50%
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{stats.abaixo50}</div>
            <p className="text-muted-foreground text-[11px]">
              {((stats.abaixo50 / students.length) * 100).toFixed(0)}% do total
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Distribuição por Faixa de Integralização
            </CardTitle>
          </CardHeader>
          <CardContent>
            <IntegralizationFaixaChart students={students} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Resumo por Faixa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs">Acima de 75%</span>
                <span className="text-xs font-medium text-emerald-500">
                  {stats.acima75} estudantes
                </span>
              </div>
              <IntegralizationBar value={Math.round((stats.acima75 / students.length) * 100)} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs">Entre 50% e 75%</span>
                <span className="text-xs font-medium text-amber-500">
                  {stats.entre50e75} estudantes
                </span>
              </div>
              <IntegralizationBar value={Math.round((stats.entre50e75 / students.length) * 100)} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-xs">Abaixo de 50%</span>
                <span className="text-xs font-medium text-red-500">
                  {stats.abaixo50} estudantes
                </span>
              </div>
              <IntegralizationBar value={Math.round((stats.abaixo50 / students.length) * 100)} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Todos os Estudantes por Integralização
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Nome</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">Curso</TableHead>
                <TableHead className="text-xs">Integralização</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedStudents.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="text-xs font-medium">{student.nome_estudante}</TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-40 truncate text-xs sm:table-cell">
                    {student.curso}
                  </TableCell>
                  <TableCell className="min-w-35">
                    <IntegralizationBar value={student.integralizacao_porcentagem_disciplinas} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
