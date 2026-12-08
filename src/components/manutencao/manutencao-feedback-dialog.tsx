'use client'

import { BookOpen, CalendarRange, Database, Hash, X } from 'lucide-react'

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
  value: number
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------

export function ManutencaoFeedbackDialog({ data, onClose }: ManutencaoFeedbackDialogProps) {
  if (!data) return null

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
              <Database className="text-destructive size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">Sistema Resetado</DialogTitle>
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
            <StatCard icon={Database} label="Estudantes apagados" value={data.totalEstudantes} />
            <StatCard icon={Hash} label="Matrículas apagadas" value={data.totalMatriculas} />
            <StatCard
              icon={CalendarRange}
              label="Frequências apagadas"
              value={data.totalFrequencias}
            />
            <StatCard icon={Database} label="Estágios apagados" value={data.totalEstagios} />
            <StatCard icon={BookOpen} label="Cursos apagados" value={data.totalCursos} />
          </div>

          {/* Message from API */}
          <p className="text-muted-foreground text-xs leading-relaxed">{data.message}</p>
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

function StatCard({ icon: Icon, label, value }: StatCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <div className="bg-destructive/10 flex size-9 shrink-0 items-center justify-center rounded-lg">
        <Icon className="text-destructive size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-muted-foreground truncate text-xs">{label}</p>
      </div>
    </div>
  )
}
