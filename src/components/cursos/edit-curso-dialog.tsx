'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil } from 'lucide-react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import type { Curso } from '@/types'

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

const formSchema = z.object({
  duracao_meses: z.coerce.number().min(1, 'Prazo normal é obrigatório'),
  limite_maximo_meses: z.coerce.number().min(1, 'Prazo limite é obrigatório'),
  nome: z.string().min(1, 'Nome do curso é obrigatório'),
})

interface EditCursoDialogProps {
  curso: Curso
  onSave?: (id: string, data: FormValues) => void
}

type FormValues = z.infer<typeof formSchema>

export function EditCursoDialog({ curso, onSave }: EditCursoDialogProps) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: {
      duracao_meses: curso.duracao_meses,
      limite_maximo_meses: curso.limite_maximo_meses,
      nome: curso.nome,
    },
  })

  function onSubmit(data: FormValues) {
    onSave?.(curso.id, data)
    setOpen(false)
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <button
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium transition-colors"
          type="button"
        >
          <Pencil className="size-3.5" />
          Editar
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Curso</DialogTitle>
          <DialogDescription>
            Altere as informações do curso <strong>{curso.nome}</strong>.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome do Curso</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Técnico em Informática" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="duracao_meses"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo Normal (meses)</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 36" type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="limite_maximo_meses"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo Limite (meses)</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 72" type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button onClick={() => setOpen(false)} type="button" variant="outline">
                Cancelar
              </Button>
              <Button type="submit">Salvar Alterações</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
