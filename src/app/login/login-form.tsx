'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Clock, Eye, EyeOff, Lock, LogIn, Mail, MailCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { checkPendingInviteAction } from '@/lib/actions/users'
import { authClient } from '@/lib/auth-client'
import { sanitizeCallbackUrl } from '@/lib/callback-url'
import { getLoginErrorMessage, LOGIN_NETWORK_ERROR_MESSAGE } from '@/lib/login-errors'
import { useUserStore } from '@/stores/user-store'

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Informe seu e-mail')
    .email('Informe um e-mail válido')
    .max(254, 'Máximo de 254 caracteres'),
  password: z.string().min(1, 'Informe sua senha').max(128, 'Máximo de 128 caracteres'),
  rememberMe: z.boolean(),
})

type LoginValues = z.infer<typeof loginSchema>

/**
 * Códigos do Better Auth que indicam credenciais inválidas — nesses casos
 * vale verificar se o e-mail tem um convite pendente (conta ainda não
 * ativada) e orientar o usuário.
 */
const CREDENTIAL_ERROR_CODES = new Set(['INVALID_EMAIL_OR_PASSWORD'])

interface LoginFormProps {
  callbackUrl?: string
  expired?: boolean
}

export function LoginForm({ callbackUrl, expired = false }: LoginFormProps) {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<null | string>(null)
  const [pendingInviteEmail, setPendingInviteEmail] = useState<null | string>(null)
  const [isPending, startTransition] = useTransition()
  const submittingRef = useRef(false)
  const signOutStaleRef = useRef<null | Promise<unknown>>(null)
  const setUser = useUserStore((state) => state.setUser)

  const form = useForm<LoginValues>({
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    resolver: zodResolver(loginSchema),
  })

  const emailValue = useWatch({ control: form.control, name: 'email' })
  const passwordValue = useWatch({ control: form.control, name: 'password' })

  // Cookie "stale" (sessão expirada/revogada em outro dispositivo): limpa no
  // mount para o usuário não ficar preso no loop de redirect (ver src/proxy.ts
  // e o redirect 401 → /login?expired=1 em lib/api-server.ts). O sign-out do
  // Better Auth sempre emite a limpeza do cookie, mesmo sem sessão válida.
  useEffect(() => {
    if (expired) {
      signOutStaleRef.current = authClient
        .signOut()
        .catch(() => {})
        .finally(() => {
          signOutStaleRef.current = null
        })
    }
  }, [expired])

  // Wrapper no event handler: o React Compiler não permite passar handlers que
  // leem refs (submittingRef/signOutStaleRef) para form.handleSubmit no render.
  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void form.handleSubmit(handleLogin)(event)
  }

  function handleLogin(data: LoginValues) {
    // Evita double-submit (Enter/clique duplo antes do re-render)
    if (submittingRef.current) return

    setErrorMessage(null)
    setPendingInviteEmail(null)
    submittingRef.current = true

    startTransition(async () => {
      try {
        // Espera a limpeza do cookie stale terminar antes do login — evita
        // que o Set-Cookie de expiração chegue DEPOIS do Set-Cookie da nova
        // sessão e apague o cookie recém-criado (corrida).
        if (signOutStaleRef.current) {
          await signOutStaleRef.current
        }

        const result = await authClient.signIn.email({
          email: data.email,
          password: data.password,
          rememberMe: data.rememberMe,
        })

        if (result.error) {
          setErrorMessage(getLoginErrorMessage(result.error))

          // Credencial inválida + convite pendente → orienta quem ainda não
          // ativou a conta. Checagem silenciosa: falha aqui não bloqueia o login.
          const code = result.error.code
          if (code && CREDENTIAL_ERROR_CODES.has(code)) {
            const check = await checkPendingInviteAction(data.email)
            if (check.success && check.data) {
              setPendingInviteEmail(check.data.email)
              setErrorMessage(null)
            }
          }
          return
        }

        // Popula o store do usuário — o header reflete na hora.
        const sessionUser = result.data?.user
        if (sessionUser) {
          setUser({ email: sessionUser.email, name: sessionUser.name })
        }

        // callbackUrl é validado contra open redirect antes do redirect pós-login
        router.push(sanitizeCallbackUrl(callbackUrl, window.location.origin) ?? '/')
        router.refresh()
      } catch {
        // Erro de rede (backend fora): o client do Better Auth lança em vez
        // de retornar { error } — sem catchAllError configurado
        setErrorMessage(LOGIN_NETWORK_ERROR_MESSAGE)
      } finally {
        submittingRef.current = false
      }
    })
  }

  function clearError() {
    if (errorMessage) setErrorMessage(null)
    if (pendingInviteEmail) setPendingInviteEmail(null)
  }

  return (
    <Card className="bg-card/70 shadow-primary/5 shadow-xl backdrop-blur-xl">
      <CardHeader>
        <CardTitle>Entrar</CardTitle>
      </CardHeader>

      <Form {...form}>
        <form noValidate onSubmit={handleFormSubmit}>
          <CardContent className="flex flex-col gap-4">
            {expired && (
              <div
                className="bg-primary/10 text-primary border-primary/20 flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                role="status"
              >
                <Clock className="size-4 shrink-0" />
                Sua sessão expirou. Entre novamente para continuar.
              </div>
            )}

            {pendingInviteEmail && (
              <div
                className="bg-primary/10 text-primary border-primary/20 flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
                role="status"
              >
                <MailCheck className="mt-0.5 size-4 shrink-0" />
                <span>
                  Este e-mail ainda não ativou o acesso. Use o link do convite recebido para definir
                  sua senha — se perdeu o link, peça ao administrador para reenviá-lo.
                </span>
              </div>
            )}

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
                        autoComplete="email"
                        autoFocus
                        className="pl-9"
                        disabled={isPending}
                        maxLength={254}
                        onChange={(event) => {
                          field.onChange(event)
                          clearError()
                        }}
                        placeholder="seu.email@ifms.edu.br"
                        type="email"
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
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
                        autoComplete="current-password"
                        className="pr-10 pl-9"
                        disabled={isPending}
                        maxLength={128}
                        onChange={(event) => {
                          field.onChange(event)
                          clearError()
                        }}
                        placeholder="Sua senha"
                        type={showPassword ? 'text' : 'password'}
                      />
                    </FormControl>
                    <Button
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-1 my-auto"
                      disabled={isPending}
                      onClick={() => setShowPassword((visible) => !visible)}
                      size="icon-sm"
                      tabIndex={-1}
                      type="button"
                      variant="ghost"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rememberMe"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <div className="flex items-center gap-2 pb-2">
                      <Checkbox
                        checked={field.value}
                        disabled={isPending}
                        id="remember-me"
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                      />
                      <label
                        className="cursor-pointer text-sm leading-none font-medium select-none"
                        htmlFor="remember-me"
                      >
                        Lembrar de mim
                      </label>
                    </div>
                  </FormControl>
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
              disabled={isPending || !emailValue || !passwordValue}
              size="lg"
              type="submit"
            >
              {isPending ? (
                'Entrando...'
              ) : (
                <>
                  <LogIn className="size-4" />
                  Entrar
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
