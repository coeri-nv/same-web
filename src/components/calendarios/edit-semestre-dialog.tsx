'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Pencil, Plus, Save } from 'lucide-react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
// import { v7 as uuidv7 } from 'uuid'
import { z } from 'zod'

import type { CalendarioSemestre } from '@/types'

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
import { hasSemestreMinDuration, SEMESTRE_MIN_DURATION_DAYS } from '@/lib/calendario-utils'

const formSchema = z
  .object({
    data_fim: z.string().min(1, 'Data de fim é obrigatória'),
    data_inicio: z.string().min(1, 'Data de início é obrigatória'),
    nome: z
      .string()
      .min(1, 'Nome do semestre é obrigatório')
      .regex(/^\d{4}\/[12]$/, 'Formato inválido. Use apenas YYYY/1 ou YYYY/2'),
  })
  .refine((data) => data.data_fim > data.data_inicio, {
    message: 'Data de término deve ser posterior à data de início',
    path: ['data_fim'],
  })
  .refine((data) => hasSemestreMinDuration(data.data_inicio, data.data_fim), {
    message: `Duração mínima do semestre é de ${SEMESTRE_MIN_DURATION_DAYS} dias`,
    path: ['data_fim'],
  })

interface EditSemestreDialogProps {
  onSave?: (data: CalendarioSemestre) => Promise<void>
  semestre?: CalendarioSemestre
}

type FormValues = z.infer<typeof formSchema>

const defaultValues: FormValues = {
  data_fim: '',
  data_inicio: '',
  nome: '',
}

export function EditSemestreDialog({ onSave, semestre }: EditSemestreDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const isEditing = !!semestre

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: semestre
      ? {
          data_fim: semestre.data_fim,
          data_inicio: semestre.data_inicio,
          nome: semestre.nome,
        }
      : defaultValues,
  })

  function generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }

    // Fallback para ambientes sem crypto.randomUUID
    return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
  }

  async function onSubmit(data: FormValues) {
    if (!onSave) return
    setSaving(true)
    try {
      await onSave({
        data_fim: data.data_fim,
        data_inicio: data.data_inicio,
        id: semestre?.id ?? generateId(),
        nome: data.nome,
      })
      setOpen(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      {isEditing ? (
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
              Editar semestre
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : (
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <DialogTrigger asChild>
                <Button className="gap-1.5 text-xs" disabled={saving} size="sm">
                  {saving ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" />
                      Novo Semestre
                    </>
                  )}
                </Button>
              </DialogTrigger>
            </TooltipTrigger>
            <TooltipContent className="text-xs" side="top">
              Adicionar novo semestre
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Semestre' : 'Novo Semestre'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Altere as datas do semestre ${semestre.nome}.`
              : 'Adicione um novo semestre letivo ao calendário acadêmico.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="space-y-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Semestre</FormLabel>
                  <FormControl>
                    <Input disabled={saving} placeholder="Ex: 2026/1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="data_inicio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de Início</FormLabel>
                    <FormControl>
                      <Input disabled={saving} type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="data_fim"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de Término</FormLabel>
                    <FormControl>
                      <Input disabled={saving} type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                disabled={saving}
                onClick={() => setOpen(false)}
                type="button"
                variant="outline"
              >
                Cancelar
              </Button>
              <Button disabled={saving} type="submit">
                {saving ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Salvando...
                  </>
                ) : isEditing ? (
                  <>
                    <Save className="size-4" />
                    Salvar Alterações
                  </>
                ) : (
                  <>
                    <Plus className="size-4" />
                    Adicionar
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
