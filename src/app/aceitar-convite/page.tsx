import type { Metadata } from 'next'

import Image from 'next/image'
import Link from 'next/link'

import { AcceptInviteForm } from './accept-invite-form'

export const metadata: Metadata = {
  title: 'Finalizar cadastro',
}

interface AcceptInvitePageProps {
  searchParams: Promise<{ token?: string }>
}

export default async function AcceptInvitePage({ searchParams }: AcceptInvitePageProps) {
  const { token } = await searchParams

  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-8 px-4 py-10">
      <Link aria-label="SAME" className="flex flex-col items-center gap-3" href="/">
        <Image
          alt="SAME Logo"
          className="mx-auto w-36 object-contain"
          draggable={false}
          height={390}
          priority
          src="/logo-full.png"
          style={{ height: 'auto' }}
          width={1144}
        />
      </Link>

      <div className="w-full max-w-sm">
        <AcceptInviteForm token={token ?? ''} />
      </div>

      <p className="text-muted-foreground text-xs">CEREL · IFMS Campus Naviraí</p>
    </main>
  )
}
