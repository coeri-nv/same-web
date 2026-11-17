import type { Metadata } from 'next'

import type { ApiError } from '@/lib/api'
import type { ApiConviteDTO, ApiUsuarioDTO } from '@/types/api'

import { fetchProfileAction } from '@/lib/actions/profile'
import { fetchInvitesAction, fetchUsersAction } from '@/lib/actions/users'

import { UsersContent } from './users-content'

export const metadata: Metadata = {
  title: 'Usuários',
}

export default async function UsersPage() {
  const [usersResult, invitesResult, profileResult] = await Promise.all([
    fetchUsersAction(),
    fetchInvitesAction(),
    fetchProfileAction(),
  ])

  const users: ApiUsuarioDTO[] = usersResult.success ? usersResult.data : []
  const invites: ApiConviteDTO[] = invitesResult.success ? invitesResult.data : []
  // Resolvido no servidor para o primeiro render do cliente ser idêntico ao
  // HTML do servidor (evita mismatch de hidratação no badge "Você").
  const currentUserEmail = profileResult.success ? profileResult.data.email : null
  // Preserva o erro estruturado da API (code, message, statusCode) para que o
  // ErrorBanner exiba o mesmo detalhamento das demais páginas (ex.: 401).
  const error: ApiError | null = usersResult.success ? invitesResult.error : usersResult.error

  return (
    <UsersContent
      currentUserEmail={currentUserEmail}
      error={error}
      initialInvites={invites}
      initialUsers={users}
    />
  )
}

export const dynamic = 'force-dynamic'
