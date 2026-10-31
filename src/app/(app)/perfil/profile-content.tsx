'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, KeyRound, Loader2, Mail, Save, Trash2, User } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import type { ApiError } from '@/lib/api'
import type { ApiUsuarioDTO } from '@/types/api'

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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ErrorBanner } from '@/components/ui/error-banner'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/ui/page-header'
import { routes } from '@/config/routes'
import {
  changePasswordAction,
  deleteAccountAction,
  updateProfileAction,
} from '@/lib/actions/profile'
import { broadcastProfileUpdated } from '@/lib/auth-broadcast'
import { authClient } from '@/lib/auth-client'
import { handleApiError } from '@/lib/toast-errors'
import { useUserStore } from '@/stores/user-store'

const dadosSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Informe seu e-mail')
    .email('Informe um e-mail válido')
    .max(255, 'Máximo de 255 caracteres'),
  nome: z.string().trim().min(2, 'Informe seu nome').max(255, 'Máximo de 255 caracteres'),
})

const senhaSchema = z
  .object({
    confirmar: z.string(),
    novaSenha: z.string().min(8, 'A nova senha deve ter no mínimo 8 caracteres'),
    senhaAtual: z.string().min(1, 'Digite sua senha atual'),
  })
  .refine((data) => data.novaSenha === data.confirmar, {
    message: 'As novas senhas não coincidem.',
    path: ['confirmar'],
  })

type DadosValues = z.infer<typeof dadosSchema>

interface ProfileContentProps {
  /** Structured API error from the initial fetch */
  initialError?: ApiError | null
  profile: ApiUsuarioDTO | null
}

type SenhaValues = z.infer<typeof senhaSchema>

export function ProfileContent({ initialError, profile }: ProfileContentProps) {
  const router = useRouter()

  return (
    <div className="space-y-6">
      <PageHeader description="Gerencie seus dados, senha e conta" title="Meu Perfil" />

      {initialError && <ErrorBanner error={initialError} onRetry={() => router.refresh()} />}

      {profile && (
        <>
          <DadosCard initialProfile={profile} />
          <SenhaCard />
          <ContaCard />
        </>
      )}
    </div>
  )
}

function ContaCard() {
  const router = useRouter()
  const [senha, setSenha] = useState('')
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const setUser = useUserStore((state) => state.setUser)

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteAccountAction(senha)

      if (!result.success) {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao excluir conta.',
        })
        return
      }

      // Sessão já foi revogada no servidor (cascata) — limpa o cookie local
      await authClient.signOut().catch(() => {})
      setUser(null)
      toast.success('Conta excluída. Até logo!')
      setOpen(false)
      router.push(routes.login)
      router.refresh()
    })
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive flex items-center gap-2">
          <AlertTriangle className="size-4" />
          Zona de perigo
        </CardTitle>
        <CardDescription>
          Excluir sua conta remove permanentemente seu usuário e desconecta todos os dispositivos.
          Esta ação não pode ser desfeita.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-2">
        <Label htmlFor="senha-excluir">Digite sua senha atual para confirmar</Label>
        {/* Username oculto para o gerenciador de senhas: sem um campo de
            username próximo, o Chrome elege o primeiro campo de texto livre
            da página (a barra de busca) como destino do e-mail salvo. Com
            este campo marcado com autocomplete="username", o Chrome o usa
            como alvo oficial. sr-only: invisível, fora da tabulação. */}
        <Input
          aria-hidden="true"
          autoComplete="username"
          className="sr-only"
          tabIndex={-1}
          type="text"
        />
        <Input
          // Confirmação da senha ATUAL: com current-password o gerenciador
          // de senhas oferece preencher a senha salva em vez de gerar uma
          // nova, e deixa de "adotar" campos aleatórios como username.
          autoComplete="current-password"
          disabled={isPending}
          id="senha-excluir"
          maxLength={128}
          onChange={(event) => setSenha(event.target.value)}
          placeholder="Sua senha atual"
          type="password"
          value={senha}
        />
      </CardContent>

      <CardFooter className="justify-end pt-4">
        <AlertDialog
          onOpenChange={(nextOpen) => {
            // Mantém o dialog aberto enquanto a exclusão está em andamento
            if (!nextOpen && isPending) return
            setOpen(nextOpen)
          }}
          open={open}
        >
          <AlertDialogTrigger asChild>
            <Button disabled={isPending || senha.length === 0} variant="destructive">
              <Trash2 className="size-4" />
              Excluir conta
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogMedia>
                <Trash2 className="text-destructive size-8" />
              </AlertDialogMedia>
              <AlertDialogTitle>Excluir conta?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação é permanente. Todos os dados de acesso (usuário, contas e sessões) serão
                removidos e você não poderá voltar a acessar o sistema com esta conta.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending} onClick={() => setOpen(false)} size="sm">
                Cancelar
              </AlertDialogCancel>
              <Button
                aria-busy={isPending}
                disabled={isPending}
                onClick={handleDelete}
                size="sm"
                type="button"
                variant="destructive"
              >
                {isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                {isPending ? 'Excluindo...' : 'Sim, excluir'}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  )
}

function DadosCard({ initialProfile }: { initialProfile: ApiUsuarioDTO }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const setUser = useUserStore((state) => state.setUser)

  const form = useForm<DadosValues>({
    defaultValues: {
      email: initialProfile.email,
      nome: initialProfile.name,
    },
    resolver: zodResolver(dadosSchema),
  })

  const values = useWatch<DadosValues>({ control: form.control })
  const hasChanges =
    (values.nome ?? '').trim() !== initialProfile.name ||
    (values.email ?? '').trim() !== initialProfile.email

  function handleSubmit(data: DadosValues) {
    startTransition(async () => {
      const result = await updateProfileAction({ email: data.email, name: data.nome })

      if (!result.success || !result.data) {
        const error = result.error

        // Conflito de e-mail → erro inline no campo
        if (error?.code === 'EMAIL_ALREADY_EXISTS') {
          form.setError('email', {
            message: 'Este e-mail já está em uso por outro usuário.',
            type: 'server',
          })
          return
        }

        // Erro de validação com details → erros inline por campo
        if (error?.code === 'VALIDATION_ERROR' && error.details) {
          for (const detail of error.details) {
            const field = detail.field === 'name' ? 'nome' : detail.field
            if (field === 'email' || field === 'nome') {
              form.setError(field as 'email' | 'nome', {
                message: detail.problem ?? detail.message,
                type: 'server',
              })
            }
          }
          return
        }

        // Outros erros → toast genérico
        handleApiError(error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao atualizar perfil.',
        })
        return
      }

      toast.success('Perfil atualizado com sucesso.')

      // Atualiza o store do usuário — o header lê daqui e reflete na hora.
      setUser(result.data)

      // Sincroniza o estado local e o server component sem recarregar a página,
      // e avisa o header (todas as abas) para refazer o fetch da sessão.
      form.reset({ email: result.data.email, nome: result.data.name })
      broadcastProfileUpdated()
      router.refresh()
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="size-4" />
          Dados pessoais
        </CardTitle>
        <CardDescription>Nome e e-mail usados no acesso ao sistema.</CardDescription>
      </CardHeader>

      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit(handleSubmit)}>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Badge variant="default">{initialProfile.role}</Badge>
              <span className="text-muted-foreground text-xs">
                Cadastrado em {formatDate(initialProfile.createdAt)}
              </span>
            </div>

            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <div className="relative">
                    <User
                      aria-hidden
                      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    />
                    <FormControl>
                      <Input
                        className="pl-9"
                        disabled={isPending}
                        maxLength={255}
                        placeholder="Seu nome"
                        {...field}
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-mail</FormLabel>
                  <div className="relative">
                    <Mail
                      aria-hidden
                      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    />
                    <FormControl>
                      <Input
                        className="pl-9"
                        disabled={isPending}
                        maxLength={255}
                        placeholder="seu.email@ifms.edu.br"
                        type="email"
                        {...field}
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>

          <CardFooter className="justify-end pt-4">
            <Button aria-busy={isPending} disabled={isPending || !hasChanges} type="submit">
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Salvar
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function SenhaCard() {
  const [isPending, startTransition] = useTransition()

  const form = useForm<SenhaValues>({
    defaultValues: {
      confirmar: '',
      novaSenha: '',
      senhaAtual: '',
    },
    resolver: zodResolver(senhaSchema),
  })

  function handleSubmit(data: SenhaValues) {
    startTransition(async () => {
      const result = await changePasswordAction({
        novaSenha: data.novaSenha,
        senhaAtual: data.senhaAtual,
      })

      if (result.success) {
        toast.success('Senha alterada. Outros dispositivos foram desconectados.')
        form.reset()
        return
      }

      const error = result.error

      // Senha atual incorreta → erro inline no campo
      if (error?.code === 'SENHA_ATUAL_INCORRETA') {
        form.setError('senhaAtual', {
          message: 'A senha informada está incorreta.',
          type: 'server',
        })
        return
      }

      // Outros erros → toast genérico
      handleApiError(error, {
        fallbackMessage: result.errorMessage ?? 'Erro ao trocar senha.',
      })
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4" />
          Segurança
        </CardTitle>
        <CardDescription>
          Troque sua senha. Os outros dispositivos com sua sessão serão desconectados.
        </CardDescription>
      </CardHeader>

      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit(handleSubmit)}>
          {/* Username oculto para o gerenciador de senhas (ver "Zona de
              perigo"): dá ao Chrome um alvo explícito de e-mail para o trio
              senha atual + nova + confirmação deste formulário. */}
          <Input
            aria-hidden="true"
            autoComplete="username"
            className="sr-only"
            tabIndex={-1}
            type="text"
          />
          <CardContent className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="senhaAtual"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Senha atual</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="current-password"
                      disabled={isPending}
                      maxLength={128}
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="novaSenha"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nova senha</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="new-password"
                      disabled={isPending}
                      maxLength={128}
                      placeholder="Mínimo 8 caracteres"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Use pelo menos 8 caracteres.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmar nova senha</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="new-password"
                      disabled={isPending}
                      maxLength={128}
                      placeholder="Repita a nova senha"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>

          <CardFooter className="justify-end pt-4">
            <Button
              aria-busy={isPending}
              disabled={isPending || !form.formState.isDirty}
              type="submit"
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <KeyRound className="size-4" />
              )}
              Trocar senha
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
