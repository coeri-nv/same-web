import type { Metadata } from 'next'

import type { ApiError } from '@/lib/api'
import type { ApiConviteDTO, ApiUsuarioDTO } from '@/types/api'

import { fetchInvitesAction, fetchUsersAction } from '@/lib/actions/users'

import { UsersContent } from './users-content'

export const metadata: Metadata = {
  title: 'Usuários',
}

export default async function UsersPage() {
  const [usersResult, invitesResult] = await Promise.all([fetchUsersAction(), fetchInvitesAction()])

  const users: ApiUsuarioDTO[] = usersResult.success ? usersResult.data : []
  const invites: ApiConviteDTO[] = invitesResult.success ? invitesResult.data : []
  // Preserva o erro estruturado da API (code, message, statusCode) para que o
  // ErrorBanner exiba o mesmo detalhamento das demais páginas (ex.: 401).
  const error: ApiError | null = usersResult.success ? invitesResult.error : usersResult.error

  return <UsersContent error={error} initialInvites={invites} initialUsers={users} />
}

export const dynamic = 'force-dynamic'
