'use client'

import { BookOpen, CalendarRange, Database, Loader2, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { ManutencaoFeedbackDialog } from '@/components/manutencao/manutencao-feedback-dialog'
import { ObservationCard } from '@/components/observation-card'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FadeIn } from '@/components/ui/fade-in'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import {
  deleteAllCalendariosAction,
  deleteAllCursosAction,
  type ManutencaoFeedback,
  resetEstudantesAction,
} from '@/lib/actions/manutencao'
import { handleApiError } from '@/lib/toast-errors'

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

interface ActionCardProps {
  description: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  loading?: boolean
  onConfirm: () => void
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

export function ManutencaoContent() {
  const router = useRouter()
  const [loadingId, setLoadingId] = useState<null | string>(null)
  const [feedback, setFeedback] = useState<ManutencaoFeedback | null>(null)

  async function handleDeleteCursos() {
    setLoadingId('cursos')
    try {
      const result = await deleteAllCursosAction()
      if (result.success) {
        setFeedback({
          message: 'Cursos sem matrículas deletados com sucesso.',
          type: 'cursos',
          ...result.data,
        })
        router.refresh()
      } else {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao apagar cursos',
        })
      }
    } finally {
      setLoadingId(null)
    }
  }

  async function handleDeleteCalendarios() {
    setLoadingId('calendarios')
    try {
      const result = await deleteAllCalendariosAction()
      if (result.success) {
        setFeedback({
          message: 'Semestres do calendário acadêmico deletados com sucesso.',
          type: 'calendarios',
          ...result.data,
        })
        router.refresh()
      } else {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao apagar calendários',
        })
      }
    } finally {
      setLoadingId(null)
    }
  }

  async function handleResetEstudantes() {
    setLoadingId('estudantes')
    try {
      const result = await resetEstudantesAction()
      if (result.success) {
        setFeedback({
          message: 'Todos os estudantes, suas matrículas e todas as frequências foram deletados.',
          type: 'estudantes',
          ...result.data,
        })
        router.refresh()
      } else {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao resetar estudantes',
        })
      }
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader description="Operações avançadas do sistema" title="Manutenção" />

      <FadeIn delay={50}>
        <ObservationCard type="danger">
          <p>
            Estas operações são <strong>destrutivas</strong> e não podem ser desfeitas. Faça um
            backup dos dados antes de prosseguir. As ações estão organizadas da menos crítica para a
            mais crítica.
          </p>
        </ObservationCard>
      </FadeIn>

      <FadeIn delay={100}>
        <div className="grid gap-4 md:grid-cols-3">
          <ActionCard
            description="Remove apenas cursos sem alunos vinculados. Cursos com matrículas ativas não serão apagados."
            icon={BookOpen}
            label="Apagar Todos os Cursos"
            loading={loadingId === 'cursos'}
            onConfirm={handleDeleteCursos}
          />
          <ActionCard
            description="Remove todos os semestres do calendário acadêmico."
            icon={CalendarRange}
            label="Apagar Todos os Calendários"
            loading={loadingId === 'calendarios'}
            onConfirm={handleDeleteCalendarios}
          />
          <ResetActionCard
            description="Apaga TODOS os registros de estudantes, matrículas e frequências. Esta ação não pode ser desfeita."
            icon={Database}
            label="Resetar Dados de Estudantes"
            loading={loadingId === 'estudantes'}
            onConfirm={handleResetEstudantes}
          />
        </div>
      </FadeIn>

      <ManutencaoFeedbackDialog data={feedback} onClose={() => setFeedback(null)} />
    </div>
  )
}

/** Shared destructive-action card with AlertDialog confirmation */
function ActionCard({ description, icon: Icon, label, loading, onConfirm }: ActionCardProps) {
  const [open, setOpen] = useState(false)
  const confirmedRef = useRef(false)

  // Close dialog when loading finishes after a confirm action
  useEffect(() => {
    if (!loading && confirmedRef.current) {
      confirmedRef.current = false
      setOpen(false)
    }
  }, [loading])

  const handleConfirm = () => {
    confirmedRef.current = true
    onConfirm()
  }

  return (
    <Card className="border-destructive/20 hover:border-destructive/40 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="bg-destructive/10 flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Icon className="text-destructive size-4" />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-sm font-medium">{label}</h3>
            <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>
          </div>
        </div>

        <AlertDialog
          onOpenChange={(nextOpen) => {
            // Keep the dialog open while the operation is running
            if (!nextOpen && loading) return
            setOpen(nextOpen)
          }}
          open={open}
        >
          <AlertDialogTrigger asChild>
            <Button className="mt-4 w-full" size="sm" variant="destructive">
              <Trash2 className="size-3.5" />
              {label}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogMedia>
                <Icon className="text-destructive size-8" />
              </AlertDialogMedia>
              <AlertDialogTitle>{label}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={loading} onClick={() => setOpen(false)} size="sm">
                Cancelar
              </AlertDialogCancel>
              <Button
                disabled={loading}
                onClick={handleConfirm}
                size="sm"
                type="button"
                variant="destructive"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Apagando…
                  </>
                ) : (
                  <>
                    <Trash2 className="size-3.5" />
                    Confirmar
                  </>
                )}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}

/** Destructive-action card with reinforced confirmation (type CONFIRMAR) */
function ResetActionCard({ description, icon: Icon, label, loading, onConfirm }: ActionCardProps) {
  const [confirmText, setConfirmText] = useState('')
  const [open, setOpen] = useState(false)
  const confirmedRef = useRef(false)

  // Close dialog when loading finishes after a confirm action
  useEffect(() => {
    if (!loading && confirmedRef.current) {
      confirmedRef.current = false
      setConfirmText('')
      setOpen(false)
    }
  }, [loading])

  const handleConfirm = () => {
    if (confirmText !== 'CONFIRMAR' || loading) return
    confirmedRef.current = true
    onConfirm()
  }

  const handleCancel = () => {
    setConfirmText('')
    setOpen(false)
  }

  return (
    <Card className="border-destructive/20 hover:border-destructive/40 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="bg-destructive/10 flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Icon className="text-destructive size-4" />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-sm font-medium">{label}</h3>
            <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>
          </div>
        </div>

        <AlertDialog
          onOpenChange={(nextOpen) => {
            // Keep the dialog open while the operation is running
            if (!nextOpen && loading) return
            setOpen(nextOpen)
          }}
          open={open}
        >
          <AlertDialogTrigger asChild>
            <Button className="mt-4 w-full" size="sm" variant="destructive">
              <Trash2 className="size-3.5" />
              {label}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogMedia>
                <Icon className="text-destructive size-8" />
              </AlertDialogMedia>
              <AlertDialogTitle>{label}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-2">
              <p className="text-destructive text-xs font-semibold">
                Digite <span className="font-mono tracking-widest">CONFIRMAR</span> para prosseguir:
              </p>
              <Input
                className="font-mono tracking-widest"
                disabled={loading}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="CONFIRMAR"
                value={confirmText}
              />
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={loading} onClick={handleCancel} size="sm">
                Cancelar
              </AlertDialogCancel>
              <Button
                disabled={confirmText !== 'CONFIRMAR' || loading}
                onClick={handleConfirm}
                size="sm"
                type="button"
                variant="destructive"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Apagando…
                  </>
                ) : (
                  <>
                    <Trash2 className="size-3.5" />
                    Confirmar
                  </>
                )}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}
