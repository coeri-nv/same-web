'use client'

import { BookOpen, CalendarRange, CheckCircle, Database, Hash, ListIcon, X } from 'lucide-react'

import type { ManutencaoFeedback } from '@/lib/actions/manutencao'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FadeIn } from '@/components/ui/fade-in'
import { Separator } from '@/components/ui/separator'

interface ManutencaoFeedbackDialogProps {
  data: ManutencaoFeedback | null
  onClose: () => void
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  muted?: boolean
  value: number
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------

export function ManutencaoFeedbackDialog({ data, onClose }: ManutencaoFeedbackDialogProps) {
  if (!data) return null

  const config = getConfig(data.type)
  const Icon = config.icon

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      open
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          {/* Icon + Title row */}
          <div className="flex items-center gap-3">
            <div className="bg-destructive/10 flex size-10 shrink-0 items-center justify-center rounded-xl">
              <Icon className="text-destructive size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">{config.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Operação concluída com sucesso
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Separator />

        <div className="space-y-4">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-3">
            {data.type === 'sistema' ? (
              <>
                <StatCard
                  icon={Database}
                  label="Estudantes apagados"
                  value={data.totalEstudantes}
                />
                <StatCard icon={Hash} label="Matrículas apagadas" value={data.totalMatriculas} />
                <StatCard
                  icon={CalendarRange}
                  label="Frequências apagadas"
                  value={data.totalFrequencias}
                />
                <StatCard icon={Database} label="Estágios apagados" value={data.totalEstagios} />
                <StatCard icon={BookOpen} label="Cursos apagados" value={data.totalCursos} />
                <StatCard
                  icon={CalendarRange}
                  label="Calendários apagados"
                  value={data.totalCalendarios}
                />
              </>
            ) : (
              <StatCard
                icon={CheckCircle}
                label={data.type === 'cursos' ? 'Cursos deletados' : 'Semestres deletados'}
                value={data.totalDeletados}
              />
            )}
            {data.type === 'cursos' && (
              <StatCard
                icon={Hash}
                label="Cursos preservados"
                muted
                value={data.totalCursosComMatriculas}
              />
            )}
          </div>

          {/* Message from API */}
          <p className="text-muted-foreground text-xs leading-relaxed">{data.message}</p>

          {/* Deleted courses list (only for cursos) */}
          {data.type === 'cursos' && data.cursosDeletados.length > 0 && (
            <FadeIn delay={100}>
              <div className="space-y-2">
                <div className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                  <ListIcon className="size-3.5" />
                  Cursos removidos
                </div>
                <div className="[&::-webkit-scrollbar-thumb]:bg-border max-h-48 scrollbar-thin overflow-y-auto rounded-lg border [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
                  <ul className="divide-y text-sm">
                    {data.cursosDeletados.map((curso) => (
                      <li className="flex items-center gap-2 px-3 py-2" key={curso.id}>
                        <div className="bg-destructive/10 flex size-6 shrink-0 items-center justify-center rounded-md">
                          <BookOpen className="text-destructive size-3" />
                        </div>
                        <div className="w-0 min-w-0 flex-1">
                          <p className="min-w-0 flex-1 wrap-break-word">{curso.nome}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </FadeIn>
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose} size="sm" variant="outline">
            <X className="size-4" />
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Sub-componentes
// ---------------------------------------------------------------------------

function getConfig(type: ManutencaoFeedback['type']) {
  switch (type) {
    case 'calendarios':
      return { icon: CalendarRange, title: 'Calendários Apagados' }
    case 'cursos':
      return { icon: BookOpen, title: 'Cursos Apagados' }
    case 'sistema':
      return { icon: Database, title: 'Sistema Resetado' }
    default:
      return { icon: Database, title: 'Dados Resetados' }
  }
}

function StatCard({ icon: Icon, label, muted, value }: StatCardProps) {
  return (
    <div className={`flex items-center gap-3 rounded-lg border p-3 ${muted ? 'opacity-60' : ''}`}>
      <div
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
          muted ? 'bg-muted' : 'bg-destructive/10'
        }`}
      >
        <Icon className={`size-4 ${muted ? 'text-muted-foreground' : 'text-destructive'}`} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-muted-foreground truncate text-xs">{label}</p>
      </div>
    </div>
  )
}
