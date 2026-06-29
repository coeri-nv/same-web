'use client'

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { useMemo, useState } from 'react'

import type { StudentEnrollment } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FadeIn } from '@/components/ui/fade-in'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { routes } from '@/config/routes'
import { students } from '@/lib/mocks/students'
import { cn } from '@/lib/utils'

interface StudentProfileContentProps {
  id: string
}

export function StudentProfileContent({ id }: StudentProfileContentProps) {
  const student = useMemo(() => students.find((s) => s.id === id), [id])

  if (!student) {
    notFound()
  }

  const vinculos = student.vinculos || []
  const [activeVinculoId, setActiveVinculoId] = useState<null | string>(
    vinculos.length > 0 ? vinculos[0].id : null,
  )

  const activeVinculo = vinculos.find((v) => v.id === activeVinculoId) || vinculos[0]
  const multipleVinculos = vinculos.length > 1

  const initials = student.nome_estudante
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="space-y-6">
      {/* Back button */}
      <FadeIn delay={0}>
        <Button asChild className="gap-1 text-xs" size="sm" variant="ghost">
          <Link href={routes.estudantes}>
            <ArrowLeft className="size-3.5" />
            Voltar para lista
          </Link>
        </Button>
      </FadeIn>

      {/* Profile header */}
      <FadeIn delay={50}>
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
                {activeVinculo && <SituationBadge situacao={activeVinculo.situacao} />}
              </div>
              {student.nome_social && (
                <p className="text-muted-foreground text-sm">Nome social: {student.nome_social}</p>
              )}
              <p className="text-muted-foreground text-xs">Matrícula: {student.matricula}</p>
              {multipleVinculos && (
                <p className="text-muted-foreground mt-1 text-xs">
                  {vinculos.length} vínculo{vinculos.length > 1 ? 's' : ''} cadastrado
                  {vinculos.length > 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      </FadeIn>

      {/* Two-column layout: Personal Info + Documents */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Personal Info */}
        <FadeIn delay={100}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <User className="size-4" />
                Informações Pessoais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <InfoRow icon={User} label="Nome" value={student.nome_estudante} />
              {student.nome_social && (
                <InfoRow icon={User} label="Nome Social" value={student.nome_social} />
              )}
              <InfoRow icon={Phone} label="Telefone" value={student.celular} />
              <InfoRow
                icon={Mail}
                label="Email Institucional"
                value={student.email_institucional}
              />
            </CardContent>
          </Card>
        </FadeIn>

        {/* Documents / Campus Info */}
        <FadeIn delay={150}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <MapPin className="size-4" />
                Dados Cadastrais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <InfoRow
                icon={MapPin}
                label="Campus"
                value={student.campus || activeVinculo?.polo || '-'}
              />
              <InfoRow icon={GraduationCap} label="Matrícula" value={student.matricula} />
              {activeVinculo && (
                <InfoRow
                  icon={BookOpen}
                  label="Matriz de Vínculo"
                  value={activeVinculo.matriz_de_vinculo}
                />
              )}
            </CardContent>
          </Card>
        </FadeIn>
      </div>

      {/* Course Enrollments Section */}
      <FadeIn delay={200}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <GraduationCap className="size-4" />
              Vínculos com Cursos
              {multipleVinculos && (
                <Badge className="ml-2 text-[10px]" variant="secondary">
                  {vinculos.length} vínculos
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {multipleVinculos ? (
              <Tabs
                defaultValue={vinculos[0]?.id}
                onValueChange={(v) => setActiveVinculoId(v)}
                value={activeVinculo?.id}
              >
                <TabsList className="mb-4 w-full flex-nowrap overflow-x-auto">
                  {vinculos.map((v) => (
                    <TabsTrigger
                      className="gap-2 text-xs whitespace-nowrap"
                      key={v.id}
                      value={v.id}
                    >
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                          v.situacao === 'Cursando' &&
                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                          v.situacao === 'Trancado' &&
                            'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
                          v.situacao === 'Concluinte' &&
                            'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
                        )}
                      >
                        {v.curso}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>

                {vinculos.map((v) => (
                  <TabsContent className="mt-0" key={v.id} value={v.id}>
                    <EnrollmentDetail enrollment={v} />
                  </TabsContent>
                ))}
              </Tabs>
            ) : vinculos[0] ? (
              <EnrollmentDetail enrollment={vinculos[0]} />
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">
                Nenhum vínculo acadêmico encontrado.
              </p>
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}

// Sub-component for enrollment details
function EnrollmentDetail({ enrollment }: { enrollment: StudentEnrollment }) {
  const tccStatus = getProgressStatus(enrollment.tcc)
  const estagioStatus = getProgressStatus(enrollment.estagio)
  const atividadeStatus = getProgressStatus(enrollment.atividade_complementar)

  return (
    <div className="space-y-6">
      {/* Enrollment info */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-muted-foreground text-xs">Curso</p>
            <p className="mt-1 text-sm font-medium">{enrollment.curso}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-muted-foreground text-xs">Coordenação</p>
            <p className="mt-1 text-sm">{enrollment.coordenacao}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-muted-foreground text-xs">Ingresso</p>
            <p className="mt-1 text-sm">{enrollment.periodo_entrada}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-muted-foreground text-xs">Conclusão Prevista</p>
            <p className="mt-1 text-sm">{enrollment.data_provavel_conclusao}</p>
          </CardContent>
        </Card>
      </div>

      {/* Academic Progress */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            Progresso Acadêmico
          </h4>
          <Badge className="text-xs" variant="secondary">
            {enrollment.integralizacao_porcentagem_disciplinas}% integralizado
          </Badge>
        </div>

        {/* Integralization bar */}
        <div className="mb-6">
          <IntegralizationBar size="md" value={enrollment.integralizacao_porcentagem_disciplinas} />
        </div>

        {/* TCC, Estágio, Atividades */}
        <div className="grid gap-4 sm:grid-cols-3">
          <ProgressCard label="TCC" status={tccStatus} />
          <ProgressCard label="Estágio" status={estagioStatus} />
          <ProgressCard label="Atividades Complementares" status={atividadeStatus} />
        </div>
      </div>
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

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground text-xs">{label}</p>
        <p className="text-sm wrap-break-word">{value}</p>
      </div>
    </div>
  )
}

function ProgressCard({
  label,
  status,
}: {
  label: string
  status: { color: string; label: string }
}) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="space-y-2">
          <p className="text-muted-foreground text-xs">{label}</p>
          <div className="flex items-center gap-2">
            <Badge className={status.color} variant="secondary">
              {status.label === 'Concluído' || status.label === 'Aprovado' ? (
                <>
                  <CheckCircle2 className="mr-1 size-3" />
                  {status.label}
                </>
              ) : (
                status.label
              )}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
