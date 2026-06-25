'use client'

import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Search,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import type { Student } from '@/types'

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

const SUSPENSION_MONTHS = 12
const EXPIRING_SOON_DAYS = 30

interface SuspensionInfo {
  elapsedDays: number
  endDate: Date
  remainingDays: number
  startDate: Date
  status: SuspensionStatus
  student: Student
  totalDays: number
}

interface SuspensionProgressBarProps {
  elapsedDays: number
  status: SuspensionStatus
  totalDays: number
}

type SuspensionStatus = 'active' | 'expired' | 'expiring'

interface SuspensionStatusBadgeProps {
  status: SuspensionStatus
}

interface SuspensionTableProps {
  students: Student[]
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

function getSuspensionInfo(student: Student): SuspensionInfo {
  const startDate = new Date(student.ultima_modificacao_status)
  const endDate = new Date(startDate)
  endDate.setMonth(endDate.getMonth() + SUSPENSION_MONTHS)

  const now = new Date()
  const totalDays = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  const elapsedDays = Math.round((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  const remainingDays = Math.max(0, totalDays - elapsedDays)

  let status: SuspensionStatus
  if (now >= endDate) {
    status = 'expired'
  } else if (remainingDays <= EXPIRING_SOON_DAYS) {
    status = 'expiring'
  } else {
    status = 'active'
  }

  return {
    elapsedDays,
    endDate,
    remainingDays,
    startDate,
    status,
    student,
    totalDays,
  }
}

function SuspensionProgressBar({ elapsedDays, status, totalDays }: SuspensionProgressBarProps) {
  const percentage = Math.min(100, Math.round((elapsedDays / totalDays) * 100))

  const barStyles = {
    active: 'bg-emerald-500',
    expired: 'bg-red-500',
    expiring: 'bg-amber-500',
  }

  return (
    <div className="flex items-center gap-2">
      <div className="bg-muted h-1.5 w-full max-w-20 overflow-hidden rounded-full">
        <div
          className={cn('h-full rounded-full transition-all', barStyles[status])}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-muted-foreground min-w-[3ch] text-[11px] tabular-nums">
        {percentage}%
      </span>
    </div>
  )
}

function SuspensionStatusBadge({ status }: SuspensionStatusBadgeProps) {
  const styles = {
    active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
    expired: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    expiring: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  }

  const labels = {
    active: 'Ativo',
    expired: 'Expirado',
    expiring: 'Expirando',
  }

  const icons = {
    active: CheckCircle2,
    expired: Ban,
    expiring: AlertTriangle,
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

const PAGE_SIZE = 10

export function SuspensionTable({ students }: SuspensionTableProps) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const suspensionData = useMemo(() => students.map(getSuspensionInfo), [students])

  const filteredData = useMemo(() => {
    return suspensionData.filter((info) => {
      if (search && !info.student.nome_estudante.toLowerCase().includes(search.toLowerCase())) {
        return false
      }
      if (statusFilter !== 'all' && info.status !== statusFilter) return false
      if (courseFilter !== 'all' && info.student.curso !== courseFilter) return false
      return true
    })
  }, [suspensionData, search, statusFilter, courseFilter])

  // Sort: expiring first, then active (by remaining days asc), then expired (by overdue days desc)
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const statusOrder = { active: 2, expired: 1, expiring: 0 }
      const aOrder = statusOrder[a.status]
      const bOrder = statusOrder[b.status]
      if (aOrder !== bOrder) return aOrder - bOrder
      return a.remainingDays - b.remainingDays
    })
  }, [filteredData])

  const totalPages = Math.ceil(sortedData.length / PAGE_SIZE)
  const paginatedData = useMemo(
    () => sortedData.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [sortedData, page],
  )

  // Reset page when filters change
  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(0)
    }
  }, [page, totalPages])

  // Stats
  const stats = useMemo(() => {
    const active = suspensionData.filter((s) => s.status === 'active').length
    const expiring = suspensionData.filter((s) => s.status === 'expiring').length
    const expired = suspensionData.filter((s) => s.status === 'expired').length
    return { active, expired, expiring, total: suspensionData.length }
  }, [suspensionData])

  const uniqueCourses = useMemo(() => [...new Set(students.map((s) => s.curso))], [students])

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
              <p className="text-muted-foreground text-xs font-medium">Total</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/30">
              <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Ativos</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats.active}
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
              <p className="text-muted-foreground text-xs font-medium">Expirando</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {stats.expiring}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <Ban className="size-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Expirados</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.expired}</p>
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
            <SelectValue placeholder="Status do trancamento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem className="text-xs" value="all">
              Todos os status
            </SelectItem>
            <SelectItem className="text-xs" value="active">
              Ativo
            </SelectItem>
            <SelectItem className="text-xs" value="expiring">
              Expirando
            </SelectItem>
            <SelectItem className="text-xs" value="expired">
              Expirado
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

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Matrícula</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="hidden text-xs md:table-cell">Curso</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Início</TableHead>
              <TableHead className="hidden text-xs sm:table-cell">Término</TableHead>
              <TableHead className="text-xs">Tempo Restante</TableHead>
              <TableHead className="hidden text-xs lg:table-cell">Progresso</TableHead>
              <TableHead className="w-15 text-xs">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell className="text-muted-foreground py-10 text-center text-sm" colSpan={9}>
                  Nenhum trancamento encontrado.
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((info) => (
                <TableRow key={info.student.id}>
                  <TableCell className="font-mono text-xs">{info.student.matricula}</TableCell>
                  <TableCell className="text-xs font-medium">
                    {info.student.nome_estudante}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden max-w-40 truncate text-xs md:table-cell">
                    {info.student.curso}
                  </TableCell>
                  <TableCell>
                    <SuspensionStatusBadge status={info.status} />
                  </TableCell>
                  <TableCell className="hidden text-xs sm:table-cell">
                    {formatDate(info.startDate)}
                  </TableCell>
                  <TableCell className="hidden text-xs sm:table-cell">
                    {formatDate(info.endDate)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium',
                        info.status === 'expired' && 'text-red-600 dark:text-red-400',
                        info.status === 'expiring' && 'text-amber-600 dark:text-amber-400',
                        info.status === 'active' && 'text-emerald-600 dark:text-emerald-400',
                      )}
                    >
                      <CalendarClock className="size-3" />
                      {info.status === 'expired'
                        ? `Há ${formatDays(info.elapsedDays - info.totalDays)}`
                        : formatDays(info.remainingDays)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <SuspensionProgressBar
                      elapsedDays={info.elapsedDays}
                      status={info.status}
                      totalDays={info.totalDays}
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
            Mostrando {page * PAGE_SIZE + 1} a {Math.min((page + 1) * PAGE_SIZE, sortedData.length)}{' '}
            de {sortedData.length} trancamentos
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
