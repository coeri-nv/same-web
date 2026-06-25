'use client'

import { CalendarRange } from 'lucide-react'
import { useState } from 'react'

import { EditSemestreDialog } from '@/components/calendarios/edit-semestre-dialog'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { semestres as initialSemestres } from '@/lib/mocks/calendars'
import { cn } from '@/lib/utils'

interface CalendarioSemestre {
  data_fim: string
  data_inicio: string
  id: string
  nome: string
}

export default function CalendariosPage() {
  const [semestres, setSemestres] = useState<CalendarioSemestre[]>(initialSemestres)

  function handleSave(data: CalendarioSemestre) {
    setSemestres((prev) => {
      const index = prev.findIndex((s) => s.id === data.id)
      if (index >= 0) {
        const updated = [...prev]
        updated[index] = data
        return updated
      }
      return [...prev, data]
    })
  }

  function handleDelete(id: string) {
    setSemestres((prev) => prev.filter((s) => s.id !== id))
  }

  const sortedSemestres = [...semestres].sort((a, b) => b.nome.localeCompare(a.nome))

  const total = semestres.length
  const activeCount = semestres.filter((s) => getSemestreStatus(s) === 'active').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Calendários</h2>
          <p className="text-muted-foreground text-sm">
            Gerenciamento dos semestres letivos do calendário acadêmico
          </p>
        </div>
        <EditSemestreDialog onSave={handleSave} />
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center gap-3 p-4">
            <div className="bg-primary/10 rounded-lg p-2">
              <CalendarRange className="text-primary size-5" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Total</p>
              <p className="text-2xl font-bold">{total}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/30">
              <div className="size-5 rounded-full bg-emerald-500" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Em Andamento</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {activeCount}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <div className="size-5 rounded-full bg-blue-500" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Futuros</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {semestres.filter((s) => getSemestreStatus(s) === 'upcoming').length}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3 p-4">
            <div className="bg-muted rounded-lg p-2">
              <div className="bg-muted-foreground/40 size-5 rounded-full" />
            </div>
            <div>
              <p className="text-muted-foreground text-xs font-medium">Encerrados</p>
              <p className="text-muted-foreground text-2xl font-bold">
                {semestres.filter((s) => getSemestreStatus(s) === 'past').length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Semestre</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">Data de Início</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">Data de Término</TableHead>
                <TableHead className="hidden text-xs md:table-cell">Duração</TableHead>
                <TableHead className="w-24 text-xs">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedSemestres.length === 0 ? (
                <TableRow>
                  <TableCell
                    className="text-muted-foreground py-10 text-center text-sm"
                    colSpan={6}
                  >
                    Nenhum semestre cadastrado. Clique em &quot;+ Novo Semestre&quot; para
                    adicionar.
                  </TableCell>
                </TableRow>
              ) : (
                sortedSemestres.map((semestre) => {
                  const status = getSemestreStatus(semestre)
                  const inicio = new Date(semestre.data_inicio + 'T12:00:00')
                  const fim = new Date(semestre.data_fim + 'T12:00:00')
                  const duracaoDias = Math.round(
                    (fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24),
                  )

                  return (
                    <TableRow key={semestre.id}>
                      <TableCell>
                        <span className="text-xs font-semibold">{semestre.nome}</span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={cn(
                            'border-0 font-medium',
                            status === 'active' &&
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                            status === 'upcoming' &&
                              'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
                            status === 'past' && 'bg-muted text-muted-foreground',
                          )}
                          variant="secondary"
                        >
                          <span
                            className={cn(
                              'mr-1 inline-block h-1.5 w-1.5 rounded-full',
                              status === 'active' && 'bg-emerald-500',
                              status === 'upcoming' && 'bg-blue-500',
                              status === 'past' && 'bg-muted-foreground/40',
                            )}
                          />
                          {status === 'active'
                            ? 'Em andamento'
                            : status === 'upcoming'
                              ? 'Futuro'
                              : 'Encerrado'}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-xs sm:table-cell">
                        {formatDate(semestre.data_inicio)}
                      </TableCell>
                      <TableCell className="hidden text-xs sm:table-cell">
                        {formatDate(semestre.data_fim)}
                      </TableCell>
                      <TableCell className="text-muted-foreground hidden text-xs md:table-cell">
                        {duracaoDias} dias
                      </TableCell>
                      <TableCell>
                        <EditSemestreDialog
                          onDelete={handleDelete}
                          onSave={handleSave}
                          semestre={semestre}
                        />
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  )
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function getSemestreStatus(semestre: CalendarioSemestre): 'active' | 'past' | 'upcoming' {
  const now = new Date()
  const inicio = new Date(semestre.data_inicio + 'T12:00:00')
  const fim = new Date(semestre.data_fim + 'T12:00:00')

  if (now >= inicio && now <= fim) return 'active'
  if (now < inicio) return 'upcoming'
  return 'past'
}
