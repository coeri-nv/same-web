'use client'

import { Loader2, Trash2 } from 'lucide-react'
import * as React from 'react'

import type { CalendarioSemestre } from '@/types'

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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface DeleteSemestreDialogProps {
  /** Will be called when the user confirms deletion. If returns a promise, the button shows loading state. */
  onConfirm?: (id: string) => Promise<void> | void
  semestre: CalendarioSemestre
}

export function DeleteSemestreDialog({ onConfirm, semestre }: DeleteSemestreDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)

  async function handleConfirm() {
    setIsPending(true)
    try {
      await onConfirm?.(semestre.id)
      setOpen(false)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog
      onOpenChange={(nextOpen) => {
        // Keep the dialog open while the deletion is running
        if (!nextOpen && isPending) return
        setOpen(nextOpen)
      }}
      open={open}
    >
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertDialogTrigger asChild>
              <button
                className="text-muted-foreground hover:text-destructive inline-flex items-center gap-1 text-xs font-medium transition-colors"
                type="button"
              >
                <Trash2 className="size-3.5" />
                Excluir
              </button>
            </AlertDialogTrigger>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="top">
            Excluir semestre
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2 />
          </AlertDialogMedia>
          <AlertDialogTitle>Excluir Semestre</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir o semestre{' '}
            <strong className="text-foreground">{semestre.nome}</strong>?
            <br />
            <br />
            Esta ação <strong className="text-foreground">não poderá ser desfeita</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} size="sm">
            Cancelar
          </AlertDialogCancel>
          <Button
            disabled={isPending}
            onClick={handleConfirm}
            size="sm"
            type="button"
            variant="destructive"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
            {isPending ? 'Excluindo...' : 'Excluir'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
