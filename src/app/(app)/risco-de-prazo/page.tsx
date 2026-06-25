'use client'

import {
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Search,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import type { Curso, Student } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
import { dynamicRoutes } from '@/config/routes'
import { cursos as cursosMock } from '@/lib/mocks/courses'
import { students } from '@/lib/mocks/students'

const MIN_INTEGRALIZATION = 50
const PAGE_SIZE = 10

interface PrazoRiscoInfo {
  course: Curso
  courseEndDate: Date
  daysOverdue: number
  student: Student
}

export default function RiscoPrazoPage() {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const cursoMap = useMemo(() => getCursoMap(cursosMock), [])

  const riscoData = useMemo(() => {
    const now = new Date()
    const result: PrazoRiscoInfo[] = []

    for (const student of students) {
      const course = cursoMap.get(student.cursoId)
      if (!course) continue

      // Skip students who are already jubilado
      if (student.situacao === 'Jubilado') continue

      const ingressDate = new Date(student.data_de_ingresso)

      // Normal course end date
      const courseEndDate = new Date(ingressDate)
      courseEndDate.setMonth(courseEndDate.getMonth() + course.duracao_meses)

      // Check: past normal end AND < 50% integralization
      if (
        now > courseEndDate &&
        student.integralizacao_porcentagem_disciplinas < MIN_INTEGRALIZATION
      ) {
        const daysOverdue = Math.round(
          (now.getTime() - courseEndDate.getTime()) / (1000 * 60 * 60 * 24),
        )
        result.push({
          course,
          courseEndDate,
          daysOverdue,
          student,
        })
      }
    }

    // Sort by most overdue first
    result.sort((a, b) => b.daysOverdue - a.daysOverdue)

    return result
  }, [cursoMap])

  const filteredData = useMemo(() => {
    return riscoData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (courseFilter !== 'all' && info.student.curso !== courseFilter) return false
      return true
    })
  }, [riscoData, search, courseFilter])

  const totalPages = Math.ceil(filteredData.length / PAGE_SIZE)
  const paginatedData = useMemo(
    () => filteredData.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [filteredData, page],
  )

  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(0)
    }
  }, [page, totalPages])

  const uniqueCourses = useMemo(
    () => [...new Set(riscoData.map((s) => s.student.curso))],
    [riscoData],
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">
          Risco de Ultrapassar o Prazo Máximo de Integralização
        </h2>
        <p className="text-muted-foreground text-sm">
          Estudantes que excederam o prazo normal do curso com menos de 50% de integralização
        </p>
      </div>

      {/* Observation card */}
      <Card className="border-l-4 border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/20">
        <CardContent className="flex items-start gap-3 p-4">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="text-muted-foreground space-y-1 text-xs">
            <p className="font-medium text-amber-700 dark:text-amber-300">O que é esta tela?</p>
            <p>
              Lista os estudantes <strong>cursando</strong> que já ultrapassaram o{' '}
              <strong>prazo normal de conclusão</strong> do curso e possuem menos de{' '}
              <strong>50% de integralização</strong> das disciplinas.
            </p>
            <p>
              Esses estudantes estão em risco de não conseguirem concluir o curso dentro do limite
              máximo, sendo candidatos a jubilamento. Recomenda-se acompanhamento prioritário pela
              coordenação.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input
            className="pl-8 text-xs"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome..."
            value={search}
          />
        </div>

        <Select onValueChange={setCourseFilter} value={courseFilter}>
          <SelectTrigger className="text-xs">
            <SelectValue placeholder="Curso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem className="text-xs" value="all">
              Todos os cursos
            </SelectItem>
            {uniqueCourses.map((curso) => (
              <SelectItem className="text-xs" key={curso} value={curso}>
                {curso}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Total em Risco
            </CardTitle>
            <AlertTriangle className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {riscoData.length}
            </div>
            <p className="text-muted-foreground text-[11px]">estudantes com prazo excedido</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Média de Integralização
            </CardTitle>
            <Clock className="size-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {riscoData.length > 0
                ? (
                    riscoData.reduce(
                      (acc, s) => acc + s.student.integralizacao_porcentagem_disciplinas,
                      0,
                    ) / riscoData.length
                  ).toFixed(1)
                : '0'}
              %
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Média de Dias Excedidos
            </CardTitle>
            <CalendarClock className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {riscoData.length > 0
                ? formatDays(
                    Math.round(
                      riscoData.reduce((acc, s) => acc + s.daysOverdue, 0) / riscoData.length,
                    ),
                  )
                : '0 dias'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Matrícula</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Fim do Prazo Normal</TableHead>
              <TableHead className="text-xs">Tempo Excedido</TableHead>
              <TableHead className="text-xs">Integralização</TableHead>
              <TableHead className="w-15 text-xs">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell className="text-muted-foreground py-10 text-center text-sm" colSpan={7}>
                  Nenhum estudante em risco encontrado.
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((info) => (
                <TableRow key={info.student.id}>
                  <TableCell className="font-mono text-xs">{info.student.matricula}</TableCell>
                  <TableCell className="text-xs font-medium">
                    {info.student.nome_estudante}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-36 truncate text-xs md:table-cell">
                    {info.student.curso}
                  </TableCell>
                  <TableCell className="hidden text-xs sm:table-cell">
                    {formatDate(info.courseEndDate)}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                      <CalendarClock className="size-3" />
                      Há {formatDays(info.daysOverdue)}
                    </span>
                  </TableCell>
                  <TableCell className="min-w-24">
                    <IntegralizationBar
                      value={info.student.integralizacao_porcentagem_disciplinas}
                    />
                  </TableCell>
                  <TableCell>
                    <Button asChild className="h-8 w-8" size="icon" variant="ghost">
                      <Link href={dynamicRoutes.estudante(info.student.id)}>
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
            Mostrando {page * PAGE_SIZE + 1} a{' '}
            {Math.min((page + 1) * PAGE_SIZE, filteredData.length)} de {filteredData.length}{' '}
            estudantes
          </p>
          <div className="flex items-center gap-2">
            <Button
              className="size-7"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              size="icon"
              variant="outline"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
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
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDays(days: number): string {
  if (days <= 0) return '0 dias'
  if (days === 1) return '1 dia'
  if (days < 30) return `${days} dias`
  const months = Math.floor(days / 30)
  const remainingDays = days % 30
  if (months === 1 && remainingDays === 0) return '1 mês'
  if (remainingDays === 0) return `${months} meses`
  if (months === 1) return `1 mês e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
  return `${months} meses e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
}

function getCursoMap(cursos: Curso[]): Map<string, Curso> {
  return new Map(cursos.map((c) => [c.id, c]))
}
