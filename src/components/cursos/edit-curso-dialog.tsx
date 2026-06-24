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
  campus: z.string().min(1, 'Campus é obrigatório'),
  coordenacao: z.string().min(1, 'Coordenação é obrigatória'),
  nome: z.string().min(1, 'Nome do curso é obrigatório'),
  polo: z.string().min(1, 'Polo é obrigatório'),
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
      campus: curso.campus,
      coordenacao: curso.coordenacao,
      nome: curso.nome,
      polo: curso.polo,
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
                name="campus"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Campus</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: IFMS Campus Naviraí" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="polo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Polo</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Naviraí" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="coordenacao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Coordenação</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Coordenadoria de Informática" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
