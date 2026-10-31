'use client'

import { AlertTriangle, BookOpen, CalendarRange, Loader2, Trash2 } from 'lucide-react'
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
  resetSistemaAction,
} from '@/lib/actions/manutencao'
import { handleApiError } from '@/lib/toast-errors'

// ---------------------------------------------------------------------------
// Níveis de risco — escalam de ambar (moderado) até vermelho intenso (extremo)
// ---------------------------------------------------------------------------

type RiskLevel = 'alto' | 'critico' | 'extremo' | 'moderado'

const RISK_CONFIG = {
  alto: {
    badge: 'bg-orange-500/10 text-orange-600',
    card: 'border-orange-500/30 hover:border-orange-500/50',
    icon: 'text-orange-600',
    label: 'Risco alto',
    trigger: 'destructive',
    triggerClass: '',
    wrap: 'bg-orange-500/10',
  },
  critico: {
    badge: 'bg-destructive/10 text-destructive',
    card: 'border-destructive/25 hover:border-destructive/45',
    icon: 'text-destructive',
    label: 'Risco crítico',
    trigger: 'destructive',
    triggerClass: '',
    wrap: 'bg-destructive/10',
  },
  extremo: {
    badge: 'bg-destructive text-white',
    card: 'border-destructive/50 hover:border-destructive/70',
    icon: 'text-destructive',
    label: 'Risco extremo',
    trigger: 'destructive',
    triggerClass: '',
    wrap: 'bg-destructive/10',
  },
  moderado: {
    badge: 'bg-amber-500/10 text-amber-600',
    card: 'border-amber-500/30 hover:border-amber-500/50',
    icon: 'text-amber-600',
    label: 'Risco médio',
    trigger: 'outline',
    triggerClass: 'border-amber-500/40 text-amber-600 hover:bg-amber-500/10 hover:text-amber-700',
    wrap: 'bg-amber-500/10',
  },
} as const

interface DangerRowProps {
  /**
   * Quando definido, exige digitar esta palavra no dialog (ex.: "CONFIRMAR").
   * Combinável com `requirePassword`.
   */
  confirmWord?: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  loading?: boolean
  /** `senha` é a senha digitada quando `requirePassword` está ativo (senão ''). */
  onConfirm: (senha: string) => void
  /** Quando true, exige a senha do admin logado no dialog (reset do sistema). */
  requirePassword?: boolean
  risk: RiskLevel
  /** Texto do botão que abre a confirmação. */
  triggerLabel: string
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

  async function handleResetSistema(senha: string) {
    setLoadingId('sistema')
    try {
      const result = await resetSistemaAction(senha)
      if (result.success) {
        setFeedback({
          message:
            'Reset completo executado. Frequências, estágios, matrículas, estudantes, cursos e calendários foram apagados. Usuários, sessões e convites foram preservados.',
          type: 'sistema',
          ...result.data,
        })
        router.refresh()
      } else {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao resetar o sistema',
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
        {/* Lista de ações, da menos crítica para a mais crítica */}
        <div className="space-y-4">
          <DangerRow
            description="Remove apenas cursos sem alunos vinculados. Cursos com matrículas ativas não serão apagados."
            icon={BookOpen}
            label="Apagar Todos os Cursos"
            loading={loadingId === 'cursos'}
            onConfirm={handleDeleteCursos}
            risk="moderado"
            triggerLabel="Apagar Cursos"
          />
          <DangerRow
            description="Remove todos os semestres do calendário acadêmico."
            icon={CalendarRange}
            label="Apagar Todos os Calendários"
            loading={loadingId === 'calendarios'}
            onConfirm={handleDeleteCalendarios}
            risk="alto"
            triggerLabel="Apagar Calendários"
          />
          <DangerRow
            description="Apaga TODO o sistema — frequências, estágios, matrículas, estudantes, cursos e calendários — em uma única transação. Usuários, sessões e convites são preservados. Confirma com a senha do admin logado."
            icon={AlertTriangle}
            label="Resetar Sistema Completo"
            loading={loadingId === 'sistema'}
            onConfirm={handleResetSistema}
            requirePassword
            risk="extremo"
            triggerLabel="Resetar Sistema"
          />
        </div>
      </FadeIn>

      <ManutencaoFeedbackDialog data={feedback} onClose={() => setFeedback(null)} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// DangerRow — linha de ação destrutiva com confirmação reforçada
// ---------------------------------------------------------------------------

function DangerRow({
  confirmWord,
  description,
  icon: Icon,
  label,
  loading,
  onConfirm,
  requirePassword = false,
  risk,
  triggerLabel,
}: DangerRowProps) {
  const styles = RISK_CONFIG[risk]
  const [confirmText, setConfirmText] = useState('')
  const [senha, setSenha] = useState('')
  const [open, setOpen] = useState(false)
  const confirmedRef = useRef(false)

  const podeConfirmar =
    (!confirmWord || confirmText === confirmWord) && (!requirePassword || senha.length > 0)

  // Close dialog when loading finishes after a confirm action
  useEffect(() => {
    if (!loading && confirmedRef.current) {
      confirmedRef.current = false
      setConfirmText('')
      setSenha('')
      setOpen(false)
    }
  }, [loading])

  const handleConfirm = () => {
    if (!podeConfirmar || loading) return
    confirmedRef.current = true
    onConfirm(senha)
  }

  const handleCancel = () => {
    setConfirmText('')
    setSenha('')
    setOpen(false)
  }

  return (
    <Card className={`transition-colors ${styles.card}`}>
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${styles.wrap}`}
          >
            <Icon className={`size-5 ${styles.icon}`} />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">{label}</h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${styles.badge}`}
              >
                {styles.label}
              </span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>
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
              <Button
                className={`w-full shrink-0 sm:w-auto ${styles.triggerClass}`}
                size="sm"
                variant={styles.trigger}
              >
                <Trash2 className="size-3.5" />
                {triggerLabel}
              </Button>
            </AlertDialogTrigger>

            <AlertDialogContent size="sm">
              <AlertDialogHeader>
                <AlertDialogMedia>
                  <Icon className={`${styles.icon} size-8`} />
                </AlertDialogMedia>
                <AlertDialogTitle>{label}</AlertDialogTitle>
                <AlertDialogDescription>{description}</AlertDialogDescription>
              </AlertDialogHeader>

              {confirmWord && (
                <div className="space-y-2">
                  <p className="text-destructive text-xs font-semibold">
                    Digite <span className="font-mono tracking-widest">{confirmWord}</span> para
                    prosseguir:
                  </p>
                  <Input
                    className="font-mono tracking-widest"
                    disabled={loading}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder={confirmWord}
                    value={confirmText}
                  />
                </div>
              )}

              {requirePassword && (
                <div className="space-y-2">
                  <p className="text-destructive text-xs font-semibold">
                    Senha do admin logado para confirmar:
                  </p>
                  {/* Username oculto para o gerenciador de senhas: sem campo
                      de username próximo, o Chrome elege o primeiro campo de
                      texto livre da página (a barra de busca) como destino
                      do e-mail salvo. sr-only: invisível, fora da tabulação. */}
                  <Input
                    aria-hidden="true"
                    autoComplete="username"
                    className="sr-only"
                    tabIndex={-1}
                    type="text"
                  />
                  <Input
                    // Confirmação da senha ATUAL do admin: current-password
                    // em vez de new-password (ver profile-content.tsx).
                    autoComplete="current-password"
                    className="font-mono"
                    disabled={loading}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Senha do admin"
                    type="password"
                    value={senha}
                  />
                </div>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel disabled={loading} onClick={handleCancel} size="sm">
                  Cancelar
                </AlertDialogCancel>
                <Button
                  disabled={!podeConfirmar || loading}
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
        </div>
      </CardContent>
    </Card>
  )
}
