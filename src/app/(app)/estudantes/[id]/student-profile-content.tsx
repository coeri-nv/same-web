'use client'

import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Copy,
  GraduationCap,
  LayoutGrid,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import type { Student, StudentEnrollment } from '@/types'

import { IntegralizationBar } from '@/components/estudantes/integralization-bar'
import { SituationBadge } from '@/components/estudantes/situation-badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FadeIn } from '@/components/ui/fade-in'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'

interface StudentProfileContentProps {
  student: Student
}

export function StudentProfileContent({ student }: StudentProfileContentProps) {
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
              <InfoRow
                action={
                  <TooltipProvider>
                    <div className="flex items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            className="size-7 shrink-0"
                            onClick={() => {
                              const phone = student.celular.replace(/\D/g, '')
                              window.open(`https://wa.me/55${phone}`, '_blank')
                            }}
                            size="icon"
                            variant="ghost"
                          >
                            <svg
                              className="size-3.5"
                              fill="currentColor"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                            </svg>
                            <span className="sr-only">Abrir WhatsApp</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <p className="text-xs">Abrir no WhatsApp</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            className="size-7 shrink-0"
                            onClick={() => {
                              navigator.clipboard.writeText(student.celular)
                              toast.success('Telefone copiado!')
                            }}
                            size="icon"
                            variant="ghost"
                          >
                            <Copy className="size-3.5" />
                            <span className="sr-only">Copiar telefone</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <p className="text-xs">Copiar telefone</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                }
                icon={Phone}
                label="Telefone"
                value={student.celular}
              />
              <InfoRow
                action={
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          className="size-7 shrink-0"
                          onClick={() => {
                            navigator.clipboard.writeText(student.email_institucional)
                            toast.success('E-mail copiado!')
                          }}
                          size="icon"
                          variant="ghost"
                        >
                          <Copy className="size-3.5" />
                          <span className="sr-only">Copiar e-mail</span>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p className="text-xs">Copiar e-mail</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                }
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
          <CardContent className="space-y-6">
            {/* Summary overview of all vínculos */}
            {multipleVinculos && (
              <div className="bg-muted/30 rounded-lg border p-3">
                <div className="mb-2 flex items-center gap-2">
                  <LayoutGrid className="text-muted-foreground size-3.5" />
                  <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                    Resumo dos Vínculos
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {vinculos.map((v) => (
                    <div
                      className="bg-background flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                      key={v.id}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">{v.curso}</p>
                        <p className="text-muted-foreground text-[10px]">
                          Ingresso: {v.periodo_entrada}
                        </p>
                      </div>
                      <SituationBadge className="shrink-0 text-[10px]" situacao={v.situacao} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {multipleVinculos ? (
              <Tabs
                defaultValue={vinculos[0]?.id}
                onValueChange={(v) => setActiveVinculoId(v)}
                value={activeVinculo?.id}
              >
                <TabsList className="mb-4 w-full flex-nowrap overflow-x-auto">
                  {vinculos.map((v, idx) => (
                    <TabsTrigger
                      className="gap-2 text-xs whitespace-nowrap"
                      key={v.id}
                      value={v.id}
                    >
                      <span>{idx + 1}º Vínculo</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                          v.situacao === 'Cursando' &&
                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                          v.situacao === 'Trancado' &&
                            'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
                          v.situacao === 'Concluinte' &&
                            'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
                          v.situacao !== 'Cursando' &&
                            v.situacao !== 'Trancado' &&
                            v.situacao !== 'Concluinte' &&
                            'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300',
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
      {/* Enrollment info header */}
      <div className="bg-muted/20 rounded-lg border px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 flex size-10 items-center justify-center rounded-full">
              <GraduationCap className="text-primary size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">{enrollment.curso}</p>
              <p className="text-muted-foreground text-xs">{enrollment.coordenacao}</p>
            </div>
          </div>
          <SituationBadge situacao={enrollment.situacao} />
        </div>
      </div>

      {/* Key dates */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
          <Calendar className="text-muted-foreground size-4 shrink-0" />
          <div>
            <p className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
              Ingresso
            </p>
            <p className="text-xs font-medium">{enrollment.periodo_entrada}</p>
            <p className="text-muted-foreground text-[10px]">
              {new Date(enrollment.data_de_ingresso).toLocaleDateString('pt-BR')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
          <MapPin className="text-muted-foreground size-4 shrink-0" />
          <div>
            <p className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
              Polo
            </p>
            <p className="text-xs font-medium">{enrollment.polo}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
          <BookOpen className="text-muted-foreground size-4 shrink-0" />
          <div>
            <p className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
              Conclusão Prevista
            </p>
            <p className="text-xs font-medium">{enrollment.data_provavel_conclusao}</p>
          </div>
        </div>
      </div>

      {/* Academic Progress */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="text-muted-foreground size-3.5" />
            <h4 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Progresso Acadêmico
            </h4>
          </div>
          <Badge
            className={cn(
              'text-xs',
              enrollment.integralizacao_porcentagem_disciplinas >= 75 &&
                'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
              enrollment.integralizacao_porcentagem_disciplinas >= 50 &&
                enrollment.integralizacao_porcentagem_disciplinas < 75 &&
                'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
              enrollment.integralizacao_porcentagem_disciplinas < 50 &&
                'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
            )}
            variant="secondary"
          >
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

      {/* Additional info */}
      <Separator />
      <div className="grid gap-4 text-xs sm:grid-cols-2">
        <div>
          <span className="text-muted-foreground">Matriz de Vínculo: </span>
          <span className="font-mono font-medium">{enrollment.matriz_de_vinculo}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Última alteração de status: </span>
          <span className="font-medium">
            {new Date(enrollment.ultima_modificacao_status).toLocaleDateString('pt-BR')}
          </span>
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
  action,
  icon: Icon,
  label,
  value,
}: {
  action?: React.ReactNode
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground text-xs">{label}</p>
        <div className="flex items-center gap-2">
          <p className="text-sm wrap-break-word">{value}</p>
          {action}
        </div>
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
    <Card className="transition-shadow hover:shadow-sm">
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
