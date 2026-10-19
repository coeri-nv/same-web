import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import Image from 'next/image'

import { getSessionCookie } from '@/lib/session-cookie'

import { LoginForm } from './login-form'

export const metadata: Metadata = {
  title: 'Login',
}

interface LoginPageProps {
  searchParams: Promise<{ callbackUrl?: string; expired?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { callbackUrl, expired } = await searchParams
  const cookieStore = await cookies()

  // O aviso de "sessão expirou" e a limpeza do cookie stale só fazem sentido
  // quando existe cookie de sessão. Sem cookie (ex.: link manual ?expired=1),
  // a página mostra o formulário limpo, sem aviso falso de expiração.
  const showExpired = expired === '1' && Boolean(getSessionCookie(cookieStore))

  return (
    <main className="bg-background relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-8">
      {/* Conteúdo */}
      <div className="relative w-full max-w-sm">
        <div className="mb-6 text-center">
          <Image
            alt="SAME Logo"
            className="mx-auto w-36 object-contain drop-shadow-sm"
            draggable={false}
            height={390}
            priority
            src="/logo-full.png"
            style={{ height: 'auto' }}
            width={1144}
          />
        </div>

        <LoginForm callbackUrl={callbackUrl} expired={showExpired} />

        <p className="text-muted-foreground mt-6 text-center text-xs">
          CEREL · IFMS Campus Naviraí
        </p>
      </div>
    </main>
  )
}
