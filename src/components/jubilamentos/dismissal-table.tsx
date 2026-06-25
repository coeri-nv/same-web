'use client'

import {
  AlertTriangle,
  Ban,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Gavel,
  Search,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import type { Curso, Student } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { cn } from '@/lib/utils'

interface DismissalInfo {
  course: Curso
  courseEndDate: Date
  daysOverdue: number
  limitEndDate: Date
  maxLimitExceededDays: number
  motivo: string
  status: DismissalStatus
  student: Student
}

type DismissalStatus = 'jubilado' | 'risco_limite' | 'risco_prazo'

interface DismissalTableProps {
  cursos: Curso[]
  minIntegralizationPercent?: number
  students: Student[]
}

const PAGE_SIZE = 10
const DEFAULT_MIN_INTEGRALIZATION = 50

export function DismissalTable({
  cursos,
  minIntegralizationPercent,
  students,
}: DismissalTableProps) {
  const minIntegralization = minIntegralizationPercent ?? DEFAULT_MIN_INTEGRALIZATION
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const cursoMap = useMemo(() => getCursoMap(cursos), [cursos])

  const dismissalData = useMemo(() => {
    const now = new Date()
    const result: DismissalInfo[] = []

    for (const student of students) {
      const course = cursoMap.get(student.cursoId)
      if (!course) continue

      const ingressDate = new Date(student.data_de_ingresso)

      // Normal course end date
      const courseEndDate = new Date(ingressDate)
      courseEndDate.setMonth(courseEndDate.getMonth() + course.duracao_meses)

      // Max limit end date
      const limitEndDate = new Date(ingressDate)
      limitEndDate.setMonth(limitEndDate.getMonth() + course.limite_maximo_meses)

      // Case 1: Already jubilado
      if (student.situacao === 'Jubilado') {
        const daysOverdue = Math.max(
          0,
          Math.round((now.getTime() - limitEndDate.getTime()) / (1000 * 60 * 60 * 24)),
        )
        result.push({
          course,
          courseEndDate,
          daysOverdue,
          limitEndDate,
          maxLimitExceededDays: daysOverdue,
          motivo: 'Ultrapassou o limite máximo de conclusão do curso',
          status: 'jubilado',
          student,
        })
        continue
      }

      // Case 2: Cursando em risco - past max limit
      if (now > limitEndDate) {
        const exceededDays = Math.round(
          (now.getTime() - limitEndDate.getTime()) / (1000 * 60 * 60 * 24),
        )
        result.push({
          course,
          courseEndDate,
          daysOverdue: exceededDays,
          limitEndDate,
          maxLimitExceededDays: exceededDays,
          motivo: `Ultrapassou o limite máximo de ${course.limite_maximo_meses} meses do curso`,
          status: 'risco_limite',
          student,
        })
        continue
      }

      // Case 3: Cursando em risco - past normal end AND < minIntegralization% integralization
      if (
        now > courseEndDate &&
        student.integralizacao_porcentagem_disciplinas < minIntegralization
      ) {
        const overdueDays = Math.round(
          (now.getTime() - courseEndDate.getTime()) / (1000 * 60 * 60 * 24),
        )
        result.push({
          course,
          courseEndDate,
          daysOverdue: overdueDays,
          limitEndDate,
          maxLimitExceededDays: 0,
          motivo: `Prazo normal de ${course.duracao_meses} meses excedido com apenas ${student.integralizacao_porcentagem_disciplinas}% de integralização (mínimo ${minIntegralization}%)`,
          status: 'risco_prazo',
          student,
        })
        continue
      }
    }

    return result
  }, [students, cursoMap, minIntegralization])

  const filteredData = useMemo(() => {
    return dismissalData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (statusFilter !== 'all' && info.status !== statusFilter) return false
      if (courseFilter !== 'all' && info.student.curso !== courseFilter) return false
      return true
    })
  }, [dismissalData, search, statusFilter, courseFilter])

  // Sort: most urgent first (risco_limite > risco_prazo > jubilado)
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const order = { jubilado: 2, risco_limite: 0, risco_prazo: 1 }
      return order[a.status] - order[b.status]
    })
  }, [filteredData])

  const totalPages = Math.ceil(sortedData.length / PAGE_SIZE)
  const paginatedData = useMemo(
    () => sortedData.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [sortedData, page],
  )

  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(0)
    }
  }, [page, totalPages])

  const stats = useMemo(() => {
    const jubilado = dismissalData.filter((s) => s.status === 'jubilado').length
    const risco_prazo = dismissalData.filter((s) => s.status === 'risco_prazo').length
    const risco_limite = dismissalData.filter((s) => s.status === 'risco_limite').length
    return { jubilado, risco_limite, risco_prazo, total: dismissalData.length }
  }, [dismissalData])

  const uniqueCourses = useMemo(
    () => [...new Set(dismissalData.map((s) => s.student.curso))],
    [dismissalData],
  )

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="bg-primary/10 rounded-lg p-2">
              <Clock className="text-primary size-5" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Total em Risco</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <Gavel className="size-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Jubilados</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.jubilado}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
              <Ban className="size-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Limite Máx. Excedido</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {stats.risco_limite}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900/30">
              <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Prazo Normal Excedido</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {stats.risco_prazo}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input
            className="pl-8 text-xs"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome..."
            value={search}
          />
        </div>

        <Select onValueChange={setStatusFilter} value={statusFilter}>
          <SelectTrigger className="text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem className="text-xs" value="all">
              Todos os status
            </SelectItem>
            <SelectItem className="text-xs" value="jubilado">
              Jubilado
            </SelectItem>
            <SelectItem className="text-xs" value="risco_limite">
              Risco (Limite Máx.)
            </SelectItem>
            <SelectItem className="text-xs" value="risco_prazo">
              Risco (Prazo Normal)
            </SelectItem>
          </SelectContent>
        </Select>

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

      {/* Config info */}
      <Card className="bg-muted/30 border-dashed">
        <CardContent className="text-muted-foreground flex items-center gap-2 p-3 text-xs">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span>
            O jubilamento considera o limite máximo de conclusão do curso configurado para cada
            curso. Alunos com prazo normal excedido e menos de {minIntegralization}% de
            integralização também são exibidos como em risco. Limites e percentuais são
            configuráveis no sistema.
          </span>
        </CardContent>
      </Card>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Matrícula</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Ingresso</TableHead>
              <TableHead className="text-xs">Integralização</TableHead>
              <TableHead className="hidden text-xs lg:table-cell">Motivo</TableHead>
              <TableHead className="w-15 text-xs">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell className="text-muted-foreground py-10 text-center text-sm" colSpan={8}>
                  Nenhum jubilamento encontrado.
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((info) => {
                const overdueDays =
                  info.status === 'jubilado' || info.status === 'risco_limite'
                    ? info.maxLimitExceededDays
                    : info.daysOverdue

                return (
                  <TableRow key={info.student.id}>
                    <TableCell className="font-mono text-xs">{info.student.matricula}</TableCell>
                    <TableCell className="text-xs font-medium">
                      {info.student.nome_estudante}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden max-w-40 truncate text-xs md:table-cell">
                      {info.student.curso}
                    </TableCell>
                    <TableCell>
                      <DismissalStatusBadge status={info.status} />
                    </TableCell>
                    <TableCell className="hidden text-xs sm:table-cell">
                      {formatDate(new Date(info.student.data_de_ingresso))}
                    </TableCell>
                    <TableCell className="min-w-24">
                      <IntegralizationBar
                        value={info.student.integralizacao_porcentagem_disciplinas}
                      />
                    </TableCell>
                    <TableCell className="hidden max-w-52 text-xs lg:table-cell">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 font-medium',
                            (info.status === 'jubilado' || info.status === 'risco_limite') &&
                              'text-purple-600 dark:text-purple-400',
                            info.status === 'risco_prazo' && 'text-amber-600 dark:text-amber-400',
                          )}
                        >
                          <CalendarClock className="size-3" />
                          <span className="truncate">{info.motivo}</span>
                        </span>
                        <span className="text-muted-foreground">
                          {overdueDays > 0 ? `Há ${formatDays(overdueDays)}` : 'Dentro do prazo'}
                        </span>
                      </div>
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
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-muted-foreground text-xs">
            Mostrando {page * PAGE_SIZE + 1} a {Math.min((page + 1) * PAGE_SIZE, sortedData.length)}{' '}
            de {sortedData.length} jubilamentos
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

function DismissalStatusBadge({ status }: { status: DismissalStatus }) {
  const styles = {
    jubilado: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    risco_limite: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    risco_prazo: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  }

  const labels = {
    jubilado: 'Jubilado',
    risco_limite: 'Risco (Limite Máx.)',
    risco_prazo: 'Risco (Prazo Normal)',
  }

  const icons = {
    jubilado: Gavel,
    risco_limite: Ban,
    risco_prazo: AlertTriangle,
  }

  const Icon = icons[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        styles[status],
      )}
    >
      <Icon className="size-3" />
      {labels[status]}
    </span>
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
