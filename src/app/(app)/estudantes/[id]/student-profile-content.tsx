'use client'

import { ArrowLeft, Calendar, Mail, Phone, User } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { useMemo } from 'react'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { routes } from '@/config/routes'
import { students } from '@/lib/mocks/students'

interface StudentProfileContentProps {
  id: string
}

export function StudentProfileContent({ id }: StudentProfileContentProps) {
  const student = useMemo(() => students.find((s) => s.id === id), [id])

  if (!student) {
    notFound()
  }

  const initials = student.nome_estudante
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const tccStatus = getProgressStatus(student.tcc)
  const estagioStatus = getProgressStatus(student.estagio)
  const atividadeStatus = getProgressStatus(student.atividade_complementar)

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
        <Link href={routes.estudantes}>
          <ArrowLeft className="size-3.5" />
          Voltar para lista
        </Link>
      </Button>

      {/* Profile header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{student.nome_estudante}</h2>
              <SituationBadge situacao={student.situacao} />
            </div>
            {student.nome_social && (
              <p className="text-muted-foreground text-sm">Nome social: {student.nome_social}</p>
            )}
            <p className="text-muted-foreground text-xs">Matrícula: {student.matricula}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Personal Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <User className="size-4" />
              Informações Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <User className="text-muted-foreground size-3.5" />
              <div>
                <p className="text-muted-foreground text-xs">Nome</p>
                <p className="text-sm">{student.nome_estudante}</p>
              </div>
            </div>
            {student.nome_social && (
              <div className="flex items-center gap-2">
                <User className="text-muted-foreground size-3.5" />
                <div>
                  <p className="text-muted-foreground text-xs">Nome Social</p>
                  <p className="text-sm">{student.nome_social}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Phone className="text-muted-foreground size-3.5" />
              <div>
                <p className="text-muted-foreground text-xs">Telefone</p>
                <p className="text-sm">{student.celular}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="text-muted-foreground size-3.5" />
              <div>
                <p className="text-muted-foreground text-xs">Email Institucional</p>
                <p className="text-sm">{student.email_institucional}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Academic Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Calendar className="size-4" />
              Informações Acadêmicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <div>
                <p className="text-muted-foreground text-xs">Curso</p>
                <p className="text-sm font-medium">{student.curso}</p>
              </div>
            </div>
            <div className="flex justify-between">
              <div>
                <p className="text-muted-foreground text-xs">Coordenação</p>
                <p className="text-sm">{student.coordenacao}</p>
              </div>
            </div>
            <Separator />
            <div className="flex justify-between">
              <div>
                <p className="text-muted-foreground text-xs">Campus</p>
                <p className="text-sm">{student.campus}</p>
              </div>
            </div>
            <div className="flex justify-between">
              <div>
                <p className="text-muted-foreground text-xs">Ingresso</p>
                <p className="text-sm">{student.periodo_entrada}</p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground text-xs">Conclusão Prevista</p>
                <p className="text-sm">{student.data_provavel_conclusao}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Academic Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Progresso Acadêmico</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Integralization */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium">Integralização das Disciplinas</span>
              <Badge className="text-xs" variant="secondary">
                {student.integralizacao_porcentagem_disciplinas}%
              </Badge>
            </div>
            <IntegralizationBar size="md" value={student.integralizacao_porcentagem_disciplinas} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="pt-4">
                <div className="space-y-1">
                  <p className="text-muted-foreground text-xs">TCC</p>
                  <Badge className={tccStatus.color} variant="secondary">
                    {tccStatus.label}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4">
                <div className="space-y-1">
                  <p className="text-muted-foreground text-xs">Estágio</p>
                  <Badge className={estagioStatus.color} variant="secondary">
                    {estagioStatus.label}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4">
                <div className="space-y-1">
                  <p className="text-muted-foreground text-xs">Atividades Complementares</p>
                  <Badge className={atividadeStatus.color} variant="secondary">
                    {atividadeStatus.label}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function getProgressStatus(value: string) {
  switch (value) {
    case 'Aprovado':
    case 'Concluído':
      return {
        color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
        label: value,
      }
    case 'Em andamento':
      return {
        color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
        label: value,
      }
    default:
      return {
        color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
        label: value,
      }
  }
}
