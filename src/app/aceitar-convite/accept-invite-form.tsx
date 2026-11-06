'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2, Lock, User, UserCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { acceptInviteAction } from '@/lib/actions/accept-invite'
import { authClient } from '@/lib/auth-client'
import { useUserStore } from '@/stores/user-store'

interface AcceptInviteFormProps {
  token: string
}

const aceitarSchema = z
  .object({
    confirmPassword: z.string(),
    nome: z
      .string()
      .trim()
      .min(2, 'Informe seu nome completo')
      .max(255, 'Máximo de 255 caracteres'),
    password: z
      .string()
      .min(8, 'A senha deve ter no mínimo 8 caracteres')
      .max(128, 'Máximo de 128 caracteres'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  })

type AceitarValues = z.infer<typeof aceitarSchema>

export function AcceptInviteForm({ token }: AcceptInviteFormProps) {
  const router = useRouter()
  const [errorMessage, setErrorMessage] = useState<null | string>(null)
  const [isPending, startTransition] = useTransition()
  const submittingRef = useRef(false)
  const setUser = useUserStore((state) => state.setUser)

  const form = useForm<AceitarValues>({
    defaultValues: {
      confirmPassword: '',
      nome: '',
      password: '',
    },
    resolver: zodResolver(aceitarSchema),
  })

  const nomeValue = useWatch({ control: form.control, name: 'nome' })
  const passwordValue = useWatch({ control: form.control, name: 'password' })
  const confirmValue = useWatch({ control: form.control, name: 'confirmPassword' })

  // Wrapper no event handler: o React Compiler não permite passar handlers que
  // leem refs (submittingRef) para form.handleSubmit no render.
  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void form.handleSubmit(handleSubmit)(event)
  }

  function handleSubmit(data: AceitarValues) {
    // Evita double-submit (Enter/clique duplo antes do re-render)
    if (submittingRef.current) return

    setErrorMessage(null)
    submittingRef.current = true

    startTransition(async () => {
      try {
        const result = await acceptInviteAction({ nome: data.nome, password: data.password, token })

        if (!result.success || !result.data) {
          // Remove o token (segredo de uso único) da barra de endereço e do
          // histórico, mantendo o formulário montado para exibir o erro
          window.history.replaceState(null, '', '/aceitar-convite')
          setErrorMessage(
            result.errorMessage ?? 'Não foi possível concluir o cadastro. Tente novamente.',
          )
          return
        }

        // Login automático: a conta acabou de ser criada — entra direto.
        // replace (não push) para o token não ficar no histórico do navegador.
        const signIn = await authClient.signIn.email({
          email: result.data.email,
          password: data.password,
          rememberMe: true,
        })

        if (signIn.error) {
          // Raro: conta criada mas login falhou — vai para o login normal
          router.replace('/login')
          return
        }

        // Popula o store do usuário — o header reflete na hora.
        const sessionUser = signIn.data?.user
        if (sessionUser) {
          setUser({ email: sessionUser.email, name: sessionUser.name })
        }

        router.replace('/dashboard')
        router.refresh()
      } catch {
        setErrorMessage('Não foi possível conectar ao servidor.')
      } finally {
        submittingRef.current = false
      }
    })
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-3 pt-6">
          <div
            className="bg-destructive/10 text-destructive border-destructive/25 flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
            role="alert"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>Link de convite inválido — o token está ausente.</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card/70 shadow-primary/5 shadow-xl backdrop-blur-xl">
      <CardHeader>
        <CardTitle>Finalizar cadastro</CardTitle>
      </CardHeader>

      <Form {...form}>
        <form noValidate onSubmit={handleFormSubmit}>
          <CardContent className="flex flex-col gap-4">
            <p className="text-muted-foreground text-sm">
              Você foi convidado a acessar o SAME. Defina seu nome e uma senha para concluir.
            </p>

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
                        autoComplete="name"
                        autoFocus
                        className="pl-9"
                        disabled={isPending}
                        maxLength={255}
                        onChange={(event) => {
                          field.onChange(event)
                          if (errorMessage) setErrorMessage(null)
                        }}
                        placeholder="Seu nome completo"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Username oculto para o gerenciador de senhas: sem um campo
                de username próximo, o Chrome elege o primeiro campo de texto
                livre da página (a barra de busca) como destino do e-mail
                salvo. sr-only: invisível, fora da tabulação. */}
            <input
              aria-hidden="true"
              autoComplete="username"
              className="sr-only"
              tabIndex={-1}
              type="text"
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Senha</FormLabel>
                  <div className="relative">
                    <Lock
                      aria-hidden
                      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    />
                    <FormControl>
                      <Input
                        autoComplete="new-password"
                        className="pl-9"
                        disabled={isPending}
                        maxLength={128}
                        onChange={(event) => {
                          field.onChange(event)
                          if (errorMessage) setErrorMessage(null)
                        }}
                        placeholder="Mínimo 8 caracteres"
                        type="password"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmar senha</FormLabel>
                  <div className="relative">
                    <Lock
                      aria-hidden
                      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    />
                    <FormControl>
                      <Input
                        autoComplete="new-password"
                        className="pl-9"
                        disabled={isPending}
                        maxLength={128}
                        onChange={(event) => {
                          field.onChange(event)
                          if (errorMessage) setErrorMessage(null)
                        }}
                        placeholder="Repita a senha"
                        type="password"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {errorMessage && (
              <div
                className="bg-destructive/10 text-destructive border-destructive/25 flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
                role="alert"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </CardContent>

          <CardFooter className="pt-4">
            <Button
              className="w-full"
              disabled={isPending || !nomeValue || !passwordValue || !confirmValue}
              size="lg"
              type="submit"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Concluindo...
                </>
              ) : (
                <>
                  <UserCheck className="size-4" />
                  Concluir cadastro
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
