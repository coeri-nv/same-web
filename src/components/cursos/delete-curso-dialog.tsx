'use client'

import { Loader2, Trash2 } from 'lucide-react'
import * as React from 'react'

import type { ApiCursoDTO as Curso } from '@/types/api'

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

interface DeleteCursoDialogProps {
  curso: Curso
  /** Will be called when the user confirms deletion. If returns a promise, the button shows loading state. */
  onConfirm?: (id: string) => Promise<void> | void
  /** Number of students currently linked to this course. If > 0, deletion is disabled. */
  studentCount?: number
}

export function DeleteCursoDialog({ curso, onConfirm, studentCount = 0 }: DeleteCursoDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)

  const hasLinkedStudents = studentCount > 0

  async function handleConfirm() {
    setIsPending(true)
    try {
      await onConfirm?.(curso.id)
      setOpen(false)
    } finally {
      setIsPending(false)
    }
  }

  const triggerButton = (
    <button
      className={
        hasLinkedStudents
          ? 'text-muted-foreground/40 inline-flex cursor-not-allowed items-center gap-1 text-xs font-medium'
          : 'text-muted-foreground hover:text-destructive inline-flex items-center gap-1 text-xs font-medium transition-colors'
      }
      disabled={hasLinkedStudents}
      type="button"
    >
      <Trash2 className="size-3.5" />
      Excluir
    </button>
  )

  return (
    <AlertDialog
      onOpenChange={
        hasLinkedStudents
          ? undefined
          : (nextOpen) => {
              // Keep the dialog open while the deletion is running
              if (!nextOpen && isPending) return
              setOpen(nextOpen)
            }
      }
      open={open}
    >
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertDialogTrigger asChild>{triggerButton}</AlertDialogTrigger>
          </TooltipTrigger>
          <TooltipContent className="max-w-56 text-xs" side="top">
            {hasLinkedStudents
              ? `Não é possível excluir este curso pois ${studentCount} estudante${studentCount !== 1 ? 's' : ''} está${studentCount !== 1 ? 'o' : ''} vinculado${studentCount !== 1 ? 's' : ''} a ele.`
              : 'Excluir curso'}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2 />
          </AlertDialogMedia>
          <AlertDialogTitle>Excluir Curso</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir o curso{' '}
            <strong className="text-foreground">{curso.nome}</strong>?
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
