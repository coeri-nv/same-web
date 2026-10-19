'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Lock, Pencil, Save } from 'lucide-react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import type { ApiCursoDTO as Curso } from '@/types/api'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

const formSchema = z
  .object({
    duracao_semestres: z.coerce
      .number()
      .min(1, 'Prazo normal é obrigatório')
      .max(20, 'Prazo normal máximo: 20 semestres'),
    limite_maximo_semestres: z.coerce
      .number()
      .min(1, 'Prazo limite é obrigatório')
      .max(40, 'Prazo limite máximo: 40 semestres'),
  })
  .refine((data) => data.limite_maximo_semestres > data.duracao_semestres, {
    message: 'Prazo limite deve ser maior que o prazo normal',
    path: ['limite_maximo_semestres'],
  })

interface EditCursoDialogProps {
  curso: Curso
  onSave?: (id: string, data: Partial<Curso>) => void
}

type FormValues = z.infer<typeof formSchema>

export function EditCursoDialog({ curso, onSave }: EditCursoDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: {
      duracao_semestres: curso.prazoIntegralizacaoSemestres,
      limite_maximo_semestres: curso.prazoLimiteIntegralizacaoSemestres,
    },
  })

  async function onSubmit(data: FormValues) {
    setIsPending(true)
    try {
      // Convert semesters back to months for storage
      await onSave?.(curso.id, {
        prazoIntegralizacaoSemestres: data.duracao_semestres,
        prazoLimiteIntegralizacaoSemestres: data.limite_maximo_semestres,
      })
      setOpen(false)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <button
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium transition-colors"
                type="button"
              >
                <Pencil className="size-3.5" />
                Editar
              </button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="top">
            Editar curso
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Curso</DialogTitle>
          <DialogDescription>
            Altere os prazos do curso <strong>{curso.nome}</strong>. O nome e o código da matriz são
            definidos no cadastro e não podem ser alterados.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="space-y-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
            {/* Read-only fields */}
            <div className="grid grid-cols-2 gap-4">
              <FormItem>
                <FormLabel className="inline-flex items-center gap-1.5">
                  Nome do Curso
                  <span className="bg-muted text-muted-foreground inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] leading-none font-medium">
                    <Lock className="size-2.5" />
                    Fixo
                  </span>
                </FormLabel>
                <FormControl>
                  <Input disabled value={curso.nome} />
                </FormControl>
              </FormItem>
              <FormItem>
                <FormLabel className="inline-flex items-center gap-1.5">
                  Código da Matriz
                  <span className="bg-muted text-muted-foreground inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] leading-none font-medium">
                    <Lock className="size-2.5" />
                    Fixo
                  </span>
                </FormLabel>
                <FormControl>
                  <Input disabled value={String(curso.matrizVinculo)} />
                </FormControl>
              </FormItem>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="duracao_semestres"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo Normal (semestres)</FormLabel>
                    <FormControl>
                      <Input
                        disabled={isPending}
                        max={20}
                        min={1}
                        placeholder="Ex: 6"
                        type="number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="limite_maximo_semestres"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo Limite (semestres)</FormLabel>
                    <FormControl>
                      <Input
                        disabled={isPending}
                        max={40}
                        min={1}
                        placeholder="Ex: 12"
                        type="number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                disabled={isPending}
                onClick={() => setOpen(false)}
                type="button"
                variant="outline"
              >
                Cancelar
              </Button>
              <Button disabled={isPending} type="submit">
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                {isPending ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
