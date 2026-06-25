'use client'

import {
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Gauge,
  Search,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import type { Curso, Student } from '@/types'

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
import { cn } from '@/lib/utils'

type RiskLevel = 'atencao' | 'critico' | 'normal'

interface TimeMonitorInfo {
  course: Curso
  elapsedPercent: number
  ingressDate: Date
  limitEndDate: Date
  remainingDays: number
  student: Student
  totalDays: number
}

const PAGE_SIZE = 10
const ATENCAO_THRESHOLD = 0.5 // 50% do tempo usado
const CRITICO_THRESHOLD = 0.75 // 75% do tempo usado

export default function MonitoramentoTempoPage() {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const cursoMap = useMemo(() => getCursoMap(cursosMock), [])

  const monitorData = useMemo(() => {
    const now = new Date()
    const result: TimeMonitorInfo[] = []

    for (const student of students) {
      const course = cursoMap.get(student.cursoId)
      if (!course) continue

      const ingressDate = new Date(student.data_de_ingresso)

      // Max limit end date
      const limitEndDate = new Date(ingressDate)
      limitEndDate.setMonth(limitEndDate.getMonth() + course.limite_maximo_meses)

      const totalDays = Math.round(
        (limitEndDate.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24),
      )
      const elapsedDays = Math.min(
        totalDays,
        Math.round((now.getTime() - ingressDate.getTime()) / (1000 * 60 * 60 * 24)),
      )
      const elapsedPercent = (elapsedDays / totalDays) * 100
      const remainingDays = Math.max(0, totalDays - elapsedDays)

      result.push({
        course,
        elapsedPercent,
        ingressDate,
        limitEndDate,
        remainingDays,
        student,
        totalDays,
      })
    }

    // Sort by closest to limit (highest elapsed % first)
    result.sort((a, b) => b.elapsedPercent - a.elapsedPercent)

    return result
  }, [cursoMap])

  const filteredData = useMemo(() => {
    return monitorData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (courseFilter !== 'all' && info.student.curso !== courseFilter) return false
      return true
    })
  }, [monitorData, search, courseFilter])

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

  // Stats
  const stats = useMemo(() => {
    const critico = monitorData.filter((s) => getRiskLevel(s.elapsedPercent) === 'critico').length
    const atencao = monitorData.filter((s) => getRiskLevel(s.elapsedPercent) === 'atencao').length
    const normal = monitorData.filter((s) => getRiskLevel(s.elapsedPercent) === 'normal').length
    return { atencao, critico, normal }
  }, [monitorData])

  const uniqueCourses = useMemo(
    () => [...new Set(monitorData.map((s) => s.student.curso))],
    [monitorData],
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Monitoramento de Tempo Integralização</h2>
        <p className="text-muted-foreground text-sm">
          Acompanhamento do tempo de curso dos estudantes em relação ao limite máximo de
          integralização
        </p>
      </div>

      {/* Observation card */}
      <Card className="border-l-4 border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20">
        <CardContent className="flex items-start gap-3 p-4">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="text-muted-foreground space-y-1 text-xs">
            <p className="font-medium text-blue-700 dark:text-blue-300">O que é esta tela?</p>
            <p>
              Exibe todos os estudantes com seu progresso de tempo em relação ao{' '}
              <strong>limite máximo de integralização</strong> de cada curso. O limite máximo é o
              prazo final que o estudante tem para concluir o curso (ex: curso de 3 anos com limite
              de 6 anos).
            </p>
            <p>
              Quanto mais próximo do limite, maior o risco de jubilamento. Considere ações de
              acompanhamento para estudantes nos níveis <strong>Atenção</strong> e{' '}
              <strong>Crítico</strong>.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Normal</CardTitle>
            <Clock className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.normal}
            </div>
            <p className="text-muted-foreground text-[11px]">Abaixo de 50% do limite</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Atenção</CardTitle>
            <AlertTriangle className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {stats.atencao}
            </div>
            <p className="text-muted-foreground text-[11px]">Entre 50% e 75% do limite</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Crítico</CardTitle>
            <Gauge className="size-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.critico}</div>
            <p className="text-muted-foreground text-[11px]">Acima de 75% do limite</p>
          </CardContent>
        </Card>
      </div>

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

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Matrícula</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Ingresso</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Limite Máx.</TableHead>
              <TableHead className="text-xs">Tempo Restante</TableHead>
              <TableHead className="text-xs">Progresso</TableHead>
              <TableHead className="w-15 text-xs">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell className="text-muted-foreground py-10 text-center text-sm" colSpan={8}>
                  Nenhum estudante encontrado.
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((info) => {
                const riskLevel = getRiskLevel(info.elapsedPercent)
                const isPastLimit = info.remainingDays === 0

                return (
                  <TableRow key={info.student.id}>
                    <TableCell className="font-mono text-xs">{info.student.matricula}</TableCell>
                    <TableCell className="text-xs font-medium">
                      {info.student.nome_estudante}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden max-w-36 truncate text-xs md:table-cell">
                      {info.student.curso}
                    </TableCell>
                    <TableCell className="hidden text-xs sm:table-cell">
                      {formatDate(info.ingressDate)}
                    </TableCell>
                    <TableCell className="hidden text-xs sm:table-cell">
                      {formatDate(info.limitEndDate)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-xs font-medium',
                          riskLevel === 'critico' && 'text-red-600 dark:text-red-400',
                          riskLevel === 'atencao' && 'text-amber-600 dark:text-amber-400',
                          riskLevel === 'normal' && 'text-emerald-600 dark:text-emerald-400',
                        )}
                      >
                        <CalendarClock className="size-3" />
                        {isPastLimit ? 'Limite excedido' : formatDays(info.remainingDays)}
                      </span>
                    </TableCell>
                    <TableCell className="min-w-28">
                      <div className="flex items-center gap-2">
                        <div className="bg-muted h-1.5 w-full max-w-16 overflow-hidden rounded-full">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              riskLevel === 'critico' && 'bg-red-500',
                              riskLevel === 'atencao' && 'bg-amber-500',
                              riskLevel === 'normal' && 'bg-emerald-500',
                            )}
                            style={{ width: `${Math.min(100, info.elapsedPercent)}%` }}
                          />
                        </div>
                        <span className="text-muted-foreground min-w-[3ch] text-[11px] tabular-nums">
                          {info.elapsedPercent.toFixed(0)}%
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

function getRiskLevel(elapsedPercent: number): RiskLevel {
  if (elapsedPercent >= CRITICO_THRESHOLD) return 'critico'
  if (elapsedPercent >= ATENCAO_THRESHOLD) return 'atencao'
  return 'normal'
}
