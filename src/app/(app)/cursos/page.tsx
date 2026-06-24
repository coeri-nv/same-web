'use client'

import { BookOpen, GraduationCap, MapPin, University } from 'lucide-react'
import { useState } from 'react'

import type { Curso } from '@/types'

import { EditCursoDialog } from '@/components/cursos/edit-curso-dialog'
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
import { cursos } from '@/lib/mocks/courses'

export default function CursosPage() {
  const [coursesList, setCoursesList] = useState<Curso[]>(cursos)

  function handleSave(id: string, data: Partial<Curso>) {
    setCoursesList((prev) => prev.map((curso) => (curso.id === id ? { ...curso, ...data } : curso)))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Cursos</h2>
        <p className="text-muted-foreground text-sm">
          Gerenciamento dos cursos cadastrados no sistema
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Total de Cursos
            </CardTitle>
            <BookOpen className="text-primary size-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{coursesList.length}</div>
            <p className="text-muted-foreground text-[11px]">cursos ativos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Coordenações
            </CardTitle>
            <GraduationCap className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(coursesList.map((c) => c.coordenacao)).size}
            </div>
            <p className="text-muted-foreground text-[11px]">coordenações distintas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Polos</CardTitle>
            <MapPin className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(coursesList.map((c) => c.polo)).size}</div>
            <p className="text-muted-foreground text-[11px]">polos distintos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">Campi</CardTitle>
            <University className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(coursesList.map((c) => c.campus)).size}
            </div>
            <p className="text-muted-foreground text-[11px]">campi distintos</p>
          </CardContent>
        </Card>
      </div>

      {/* Courses table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Cursos Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Nome do Curso</TableHead>
                <TableHead className="hidden text-xs md:table-cell">Campus</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">Polo</TableHead>
                <TableHead className="hidden text-xs lg:table-cell">Coordenação</TableHead>
                <TableHead className="w-20 text-xs">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coursesList.length === 0 ? (
                <TableRow>
                  <TableCell
                    className="text-muted-foreground py-10 text-center text-sm"
                    colSpan={5}
                  >
                    Nenhum curso cadastrado.
                  </TableCell>
                </TableRow>
              ) : (
                coursesList.map((curso) => (
                  <TableRow key={curso.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <BookOpen className="text-muted-foreground hidden h-3.5 w-3.5 shrink-0 sm:block" />
                        <span className="text-xs font-medium">{curso.nome}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-xs md:table-cell">
                      <Badge
                        className="bg-muted text-muted-foreground hover:bg-muted border-0 font-normal"
                        variant="secondary"
                      >
                        {curso.campus}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden text-xs sm:table-cell">{curso.polo}</TableCell>
                    <TableCell className="text-muted-foreground hidden max-w-40 truncate text-xs lg:table-cell">
                      {curso.coordenacao}
                    </TableCell>
                    <TableCell>
                      <EditCursoDialog curso={curso} onSave={handleSave} />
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
