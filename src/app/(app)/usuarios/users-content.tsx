'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Copy, Loader2, Mail, RefreshCcw, Trash2, UserPlus, Users, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import type { Column } from '@/components/ui/data-table'
import type { ApiError } from '@/lib/api'
import type { ApiConviteDTO, ApiUsuarioDTO } from '@/types/api'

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/ui/data-table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ErrorBanner } from '@/components/ui/error-banner'
import { FadeIn } from '@/components/ui/fade-in'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/ui/page-header'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  createInviteAction,
  deleteUserAction,
  resendInviteAction,
  revokeInviteAction,
} from '@/lib/actions/users'
import { isAuthDisabled } from '@/lib/auth-config'
import { copyToClipboard } from '@/lib/clipboard'
import { handleApiError } from '@/lib/toast-errors'

interface CreateUsersColumnsOptions {
  authDisabled: boolean
  onDeleted: () => void
  onlyUser: boolean
  usuarioAtualEmail: null | string
  usuarioDesconhecido: boolean
}

interface UsersContentProps {
  /** E-mail do usuário logado, resolvido no servidor (SSR estável) */
  currentUserEmail?: null | string
  /** Structured API error from the initial fetch (null when both requests succeeded) */
  error?: ApiError | null
  initialInvites: ApiConviteDTO[]
  initialUsers: ApiUsuarioDTO[]
}

export function UsersContent({
  currentUserEmail,
  error,
  initialInvites,
  initialUsers,
}: UsersContentProps) {
  const router = useRouter()
  const authDisabled = isAuthDisabled()
  const usuarioAtualEmail = currentUserEmail?.toLowerCase() ?? null

  const columns = createUsersColumns({
    authDisabled,
    onDeleted: refresh,
    onlyUser: initialUsers.length <= 1,
    usuarioAtualEmail,
    usuarioDesconhecido: !authDisabled && usuarioAtualEmail === null,
  })

  function refresh() {
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        description="Gerencie os acessos ao sistema: usuários e convites"
        title="Usuários"
      />

      {error && <ErrorBanner error={error} onRetry={refresh} />}

      <FadeIn delay={50}>
        {authDisabled ? (
          // Criar convite exige identidade (o backend registra quem convidou).
          // No modo sem autenticação o POST /convites responde 401 — esconde
          // a ação em vez de deixar o usuário cair num erro previsível.
          <p className="text-muted-foreground text-xs">
            Criação de convites indisponível no modo sem autenticação.
          </p>
        ) : (
          <div className="flex justify-end">
            <InviteDialog onCreated={refresh} />
          </div>
        )}
      </FadeIn>

      <FadeIn delay={100}>
        <DataTable
          columns={columns}
          data={initialUsers}
          emptyMessage="Nenhum usuário cadastrado ainda."
          keyExtractor={(user) => user.id}
        />
      </FadeIn>

      <FadeIn delay={150}>
        <InvitesList invites={initialInvites} onRevoke={refresh} />
      </FadeIn>
    </div>
  )
}

function createUsersColumns({
  authDisabled,
  onDeleted,
  onlyUser,
  usuarioAtualEmail,
  usuarioDesconhecido,
}: CreateUsersColumnsOptions): Column<ApiUsuarioDTO>[] {
  return [
    {
      accessorKey: 'name',
      cell: (user) => (
        <span className="flex items-center gap-1.5 text-xs font-medium">
          {user.name}
          {usuarioAtualEmail !== null && user.email.toLowerCase() === usuarioAtualEmail && (
            <Badge
              className="border-primary/20 bg-primary/10 text-primary px-1.5 text-[10px] font-medium"
              variant="secondary"
            >
              Você
            </Badge>
          )}
        </span>
      ),
      header: 'Nome',
      sortable: true,
      sortValue: (user) => user.name,
    },
    {
      accessorKey: 'email',
      cell: (user) => <span className="text-muted-foreground text-xs">{user.email}</span>,
      className: 'hidden md:table-cell',
      header: 'E-mail',
      sortable: true,
      sortValue: (user) => user.email,
    },
    {
      accessorKey: 'role',
      cell: (user) => <Badge variant="default">{user.role}</Badge>,
      header: 'Role',
      sortable: true,
      sortValue: (user) => user.role,
    },
    {
      accessorKey: 'createdAt',
      cell: (user) => (
        <span className="text-muted-foreground text-xs">
          {new Date(user.createdAt).toLocaleDateString('pt-BR')}
        </span>
      ),
      className: 'hidden lg:table-cell text-muted-foreground',
      header: 'Cadastro',
      sortable: true,
      sortValue: (user) => user.createdAt,
    },
    {
      accessorKey: 'acoes',
      cell: (user) => {
        const isSelf = usuarioAtualEmail !== null && user.email.toLowerCase() === usuarioAtualEmail

        return (
          <DeleteUserDialog
            disabledReason={
              authDisabled
                ? 'Exclusão indisponível no modo sem autenticação.'
                : usuarioDesconhecido
                  ? 'Não foi possível identificar seu usuário. Recarregue a página.'
                  : onlyUser
                    ? 'Não é possível excluir o único usuário do sistema.'
                    : isSelf
                      ? 'Para excluir sua própria conta, use a página Meu Perfil.'
                      : null
            }
            onDeleted={onDeleted}
            user={user}
          />
        )
      },
      className: 'w-16',
      header: 'Ações',
      headerClassName: 'w-16',
      tooltip: 'Excluir o usuário do sistema',
    },
  ]
}

function DeleteUserDialog({
  disabledReason,
  onDeleted,
  user,
}: {
  disabledReason: null | string
  onDeleted: () => void
  user: ApiUsuarioDTO
}) {
  const [open, setOpen] = useState(false)
  const [senha, setSenha] = useState('')
  const [senhaError, setSenhaError] = useState<null | string>(null)
  const [isPending, startTransition] = useTransition()
  const disabled = disabledReason !== null

  function handleOpenChange(nextOpen: boolean) {
    // Mantém o dialog aberto enquanto a exclusão está em andamento
    if (!nextOpen && isPending) return

    if (!nextOpen) {
      setSenha('')
      setSenhaError(null)
    }

    setOpen(nextOpen)
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteUserAction(user.id, senha)

      if (!result.success) {
        // Senha atual incorreta → erro inline, como na página Meu Perfil
        if (result.error?.code === 'SENHA_ATUAL_INCORRETA') {
          setSenhaError('A senha informada está incorreta.')
          return
        }

        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao excluir usuário.',
        })
        return
      }

      toast.success(`Usuário ${user.name} excluído.`)
      setOpen(false)
      setSenha('')
      setSenhaError(null)
      onDeleted()
    })
  }

  return (
    <AlertDialog onOpenChange={handleOpenChange} open={open}>
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            {/* Botão desabilitado não emite eventos de ponteiro (o próprio
                Button aplica disabled:pointer-events-none). O span recebe o
                hover/foco e mantém o tooltip com o motivo da desativação. */}
            <span className="inline-flex" tabIndex={disabled ? 0 : undefined}>
              <AlertDialogTrigger asChild>
                <Button
                  aria-label={`Excluir usuário ${user.name}`}
                  disabled={disabled || isPending}
                  size="icon-sm"
                  variant="ghost"
                >
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </Button>
              </AlertDialogTrigger>
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-56 text-xs" side="top">
            {isPending ? 'Excluindo usuário...' : (disabledReason ?? 'Excluir usuário')}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2 />
          </AlertDialogMedia>
          <AlertDialogTitle>Excluir usuário</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir <strong className="text-foreground">{user.name}</strong>{' '}
            (<span className="text-foreground">{user.email}</span>)? Os acessos e sessões desse
            usuário serão removidos e esta ação{' '}
            <strong className="text-foreground">não poderá ser desfeita</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`senha-excluir-${user.id}`}>Digite sua senha atual para confirmar</Label>
          {/* Username oculto para o gerenciador de senhas — mesmo padrão do Perfil */}
          <input
            aria-hidden="true"
            autoComplete="username"
            className="sr-only"
            tabIndex={-1}
            type="text"
          />
          <Input
            aria-invalid={senhaError !== null}
            autoComplete="current-password"
            disabled={isPending}
            id={`senha-excluir-${user.id}`}
            maxLength={128}
            onChange={(event) => {
              setSenha(event.target.value)
              if (senhaError) setSenhaError(null)
            }}
            placeholder="Sua senha atual"
            type="password"
            value={senha}
          />
          {senhaError && (
            <p className="text-destructive text-xs" role="alert">
              {senhaError}
            </p>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} size="sm">
            Cancelar
          </AlertDialogCancel>
          <Button
            aria-busy={isPending}
            disabled={isPending || senha.length === 0}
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
  )
}

const conviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Informe o e-mail')
    .email('Informe um e-mail válido')
    .max(255, 'Máximo de 255 caracteres'),
  nome: z.string().trim().max(255, 'Máximo de 255 caracteres'),
})

type ConviteValues = z.infer<typeof conviteSchema>

function InviteDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [inviteLink, setInviteLink] = useState<null | string>(null)
  const [copied, setCopied] = useState(false)
  const [isPending, startTransition] = useTransition()

  const form = useForm<ConviteValues>({
    defaultValues: {
      email: '',
      nome: '',
    },
    resolver: zodResolver(conviteSchema),
  })

  const emailValue = useWatch({ control: form.control, name: 'email' })

  function handleSubmit(data: ConviteValues) {
    startTransition(async () => {
      const result = await createInviteAction({ email: data.email, nome: data.nome })

      if (!result.success || !result.data) {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao criar convite.',
        })
        return
      }

      const link = `${window.location.origin}/aceitar-convite?token=${encodeURIComponent(result.data.token)}`
      setInviteLink(link)
      setCopied(false)
      form.reset()
    })
  }

  async function handleCopy() {
    if (!inviteLink) return

    const success = await copyToClipboard(inviteLink)

    if (!success) {
      toast.error('Não foi possível copiar o link. Selecione o texto e copie manualmente.')
      return
    }

    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleOpenChange(next: boolean) {
    setOpen(next)

    // Ao fechar (X, clique fora ou Concluir), limpa o link e atualiza a lista
    if (!next) {
      setInviteLink(null)
      onCreated()
    }
  }

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="size-4" />
          Convidar usuário
        </Button>
      </DialogTrigger>
      <DialogContent
        onEscapeKeyDown={(event) => {
          // Com o link na tela, impede fechar por Escape e perder o convite gerado
          if (inviteLink) event.preventDefault()
        }}
        onInteractOutside={(event) => {
          // Com o link na tela, impede fechar por clique fora e perder o convite gerado
          if (inviteLink) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>Convidar usuário</DialogTitle>
          <DialogDescription>
            {inviteLink
              ? 'Copie o link e envie ao convidado. Ele expira em 7 dias e só pode ser usado uma vez.'
              : 'O convidado recebe um link para definir nome e senha e concluir o cadastro.'}
          </DialogDescription>
        </DialogHeader>

        {inviteLink ? (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="bg-muted flex items-center gap-2 rounded-md border p-2">
              <Mail className="text-muted-foreground size-4 shrink-0" />
              <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                {inviteLink}
              </span>
            </div>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleCopy} variant="outline">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? 'Copiado!' : 'Copiar link'}
              </Button>
              <Button onClick={() => handleOpenChange(false)}>
                <Check className="size-4" />
                Concluir
              </Button>
            </div>
          </div>
        ) : (
          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(handleSubmit)}>
              <div className="flex flex-col gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input
                          autoFocus
                          disabled={isPending}
                          maxLength={255}
                          placeholder="fulano@ifms.edu.br"
                          type="email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nome"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome (opcional)</FormLabel>
                      <FormControl>
                        <Input
                          disabled={isPending}
                          maxLength={255}
                          placeholder="Nome do convidado"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter className="pt-4">
                <Button disabled={isPending || !emailValue} type="submit">
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserPlus className="size-4" />
                  )}
                  Gerar convite
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function InvitesList({ invites, onRevoke }: { invites: ApiConviteDTO[]; onRevoke: () => void }) {
  if (invites.length === 0) return null

  const pendentes = invites.filter((invite) => !invite.usado && !isExpired(invite))
  const historico = invites.filter((invite) => invite.usado || isExpired(invite))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="size-4" />
          Convites
        </CardTitle>
        <CardDescription>Convites criados para acesso ao sistema.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {pendentes.length === 0 && historico.length === 0 && (
          <p className="text-muted-foreground text-sm">Nenhum convite criado ainda.</p>
        )}

        {pendentes.map((invite) => (
          <div
            className="flex items-center justify-between gap-3 rounded-md border p-3"
            key={invite.id}
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-medium">{invite.email}</span>
              <span className="text-muted-foreground text-xs">
                {invite.nome ? `${invite.nome} · ` : ''}expira em{' '}
                {new Date(invite.expiresAt).toLocaleDateString('pt-BR')}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge variant="default">Pendente</Badge>
              <ResendButton invite={invite} onResent={onRevoke} />
              <RevokeButton email={invite.email} inviteId={invite.id} onRevoked={onRevoke} />
            </div>
          </div>
        ))}

        {historico.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {historico.map((invite) => (
              <div
                className="text-muted-foreground flex items-center justify-between gap-3 rounded-md px-3 py-1.5 text-xs"
                key={invite.id}
              >
                <span className="truncate">{invite.email}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <span>{invite.usado ? 'Utilizado' : 'Expirado'}</span>
                  <RevokeButton
                    email={invite.email}
                    inviteId={invite.id}
                    onRevoked={onRevoke}
                    variant="delete"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function isExpired(invite: ApiConviteDTO): boolean {
  return new Date(invite.expiresAt).getTime() <= Date.now()
}

function ResendButton({ invite, onResent }: { invite: ApiConviteDTO; onResent: () => void }) {
  const [isPending, startTransition] = useTransition()
  const [openConfirm, setOpenConfirm] = useState(false)
  const [inviteLink, setInviteLink] = useState<null | string>(null)
  const [copied, setCopied] = useState(false)

  function handleResend() {
    startTransition(async () => {
      const result = await resendInviteAction(invite.id)

      if (!result.success || !result.data) {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? 'Erro ao reenviar convite.',
        })
        return
      }

      setInviteLink(
        `${window.location.origin}/aceitar-convite?token=${encodeURIComponent(result.data.token)}`,
      )
      setCopied(false)
      onResent()
    })
  }

  async function handleCopy() {
    if (!inviteLink) return

    const success = await copyToClipboard(inviteLink)

    if (!success) {
      toast.error('Não foi possível copiar o link. Selecione o texto e copie manualmente.')
      return
    }

    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              aria-label={`Reenviar convite para ${invite.email}`}
              disabled={isPending}
              onClick={() => setOpenConfirm(true)}
              size="icon-sm"
              variant="ghost"
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCcw className="size-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="top">
            Reenviar link
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <AlertDialog
        onOpenChange={(nextOpen) => {
          // Mantém o dialog aberto enquanto a ação está em andamento
          if (!nextOpen && isPending) return
          setOpenConfirm(nextOpen)
        }}
        open={openConfirm}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-primary/10 text-primary">
              <RefreshCcw />
            </AlertDialogMedia>
            <AlertDialogTitle>Reenviar convite</AlertDialogTitle>
            <AlertDialogDescription>
              O link atual de <strong className="text-foreground">{invite.email}</strong> será
              invalidado e um novo link será gerado. O destinatário precisará usar o novo link para
              concluir o cadastro.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending} size="sm">
              Cancelar
            </AlertDialogCancel>
            <Button
              disabled={isPending}
              onClick={() => {
                setOpenConfirm(false)
                handleResend()
              }}
              size="sm"
              type="button"
            >
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCcw className="size-4" />
              )}
              {isPending ? 'Reenviando...' : 'Reenviar'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog onOpenChange={(next) => !next && setInviteLink(null)} open={inviteLink !== null}>
        <DialogContent
          onEscapeKeyDown={(event) => {
            if (inviteLink) event.preventDefault()
          }}
          onInteractOutside={(event) => {
            if (inviteLink) event.preventDefault()
          }}
        >
          <DialogHeader>
            <DialogTitle>Reenviar convite</DialogTitle>
            <DialogDescription>
              Novo link gerado para {invite.email}. O link anterior foi invalidado. Ele expira em 7
              dias e só pode ser usado uma vez.
            </DialogDescription>
          </DialogHeader>

          {inviteLink && (
            <div className="flex min-w-0 flex-col gap-3">
              <div className="bg-muted flex items-center gap-2 rounded-md border p-2">
                <Mail className="text-muted-foreground size-4 shrink-0" />
                <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                  {inviteLink}
                </span>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={handleCopy} variant="outline">
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copied ? 'Copiado!' : 'Copiar link'}
                </Button>
                <Button onClick={() => setInviteLink(null)}>
                  <Check className="size-4" />
                  Concluir
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function RevokeButton({
  email,
  inviteId,
  onRevoked,
  variant = 'revoke',
}: {
  email: string
  inviteId: string
  onRevoked: () => void
  /** 'delete' para convites usados/expirados (histórico) — a ação é excluir, não revogar */
  variant?: 'delete' | 'revoke'
}) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const isDelete = variant === 'delete'
  const actionLabel = isDelete ? 'Excluir do histórico' : 'Revogar convite'
  const successMessage = isDelete ? 'Convite removido do histórico.' : 'Convite revogado.'
  const errorMessage = isDelete ? 'Erro ao excluir convite.' : 'Erro ao revogar convite.'
  const confirmLabel = isDelete ? 'Excluir' : 'Revogar'
  const pendingLabel = isDelete ? 'Excluindo...' : 'Revogando...'
  const ActionIcon = isDelete ? Trash2 : X

  function handleRevoke() {
    startTransition(async () => {
      const result = await revokeInviteAction(inviteId)

      if (result.success) {
        toast.success(successMessage)
        onRevoked()
        setOpen(false)
      } else {
        handleApiError(result.error, {
          fallbackMessage: result.errorMessage ?? errorMessage,
        })
      }
    })
  }

  return (
    <AlertDialog
      onOpenChange={(nextOpen) => {
        // Mantém o dialog aberto enquanto a ação está em andamento
        if (!nextOpen && isPending) return
        setOpen(nextOpen)
      }}
      open={open}
    >
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertDialogTrigger asChild>
              <Button aria-label={actionLabel} disabled={isPending} size="icon-sm" variant="ghost">
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ActionIcon className="size-4" />
                )}
              </Button>
            </AlertDialogTrigger>
          </TooltipTrigger>
          <TooltipContent className="text-xs" side="top">
            {actionLabel}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <ActionIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>{isDelete ? 'Excluir convite' : 'Revogar convite'}</AlertDialogTitle>
          <AlertDialogDescription>
            {isDelete ? (
              <>
                Tem certeza que deseja excluir o convite de{' '}
                <strong className="text-foreground">{email}</strong> do histórico? Esta ação{' '}
                <strong className="text-foreground">não poderá ser desfeita</strong>.
              </>
            ) : (
              <>
                Tem certeza que deseja revogar o convite para{' '}
                <strong className="text-foreground">{email}</strong>? O link será invalidado
                imediatamente e esta ação{' '}
                <strong className="text-foreground">não poderá ser desfeita</strong>.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} size="sm">
            Cancelar
          </AlertDialogCancel>
          <Button
            disabled={isPending}
            onClick={handleRevoke}
            size="sm"
            type="button"
            variant="destructive"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ActionIcon className="size-4" />
            )}
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
