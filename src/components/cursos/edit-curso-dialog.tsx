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
  codigo_matriz: z
    .string()
    .min(3, 'Código da matriz deve ter 3 dígitos')
    .max(3, 'Código da matriz deve ter 3 dígitos')
    .regex(/^\d{3}$/, 'Código da matriz deve conter apenas 3 dígitos'),
  duracao_semestres: z.coerce.number().min(1, 'Prazo normal é obrigatório'),
  limite_maximo_semestres: z.coerce.number().min(1, 'Prazo limite é obrigatório'),
  nome: z.string().min(1, 'Nome do curso é obrigatório'),
})

interface EditCursoDialogProps {
  curso: Curso
  onSave?: (id: string, data: Partial<Curso>) => void
}

type FormValues = z.infer<typeof formSchema>

export function EditCursoDialog({ curso, onSave }: EditCursoDialogProps) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: {
      codigo_matriz: curso.codigo_matriz,
      duracao_semestres: Math.round(curso.duracao_meses / 6),
      limite_maximo_semestres: Math.round(curso.limite_maximo_meses / 6),
      nome: curso.nome,
    },
  })

  function onSubmit(data: FormValues) {
    // Convert semesters back to months for storage
    onSave?.(curso.id, {
      codigo_matriz: data.codigo_matriz,
      duracao_meses: data.duracao_semestres * 6,
      limite_maximo_meses: data.limite_maximo_semestres * 6,
      nome: data.nome,
    })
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

            <FormField
              control={form.control}
              name="codigo_matriz"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Código da Matriz de Vínculo</FormLabel>
                  <FormControl>
                    <Input
                      maxLength={3}
                      placeholder="Ex: 001"
                      {...field}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 3)
                        field.onChange(val)
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="duracao_semestres"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo Normal (semestres)</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 6" type="number" {...field} />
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
                      <Input placeholder="Ex: 12" type="number" {...field} />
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
