import type { Metadata } from 'next'

import type { ApiUsuarioDTO } from '@/types/api'

import { fetchProfileAction } from '@/lib/actions/profile'

import { ProfileContent } from './profile-content'

export const metadata: Metadata = {
  title: 'Perfil',
}

export default async function ProfilePage() {
  const result = await fetchProfileAction()
  const profile: ApiUsuarioDTO | null = result.success ? result.data : null

  return <ProfileContent initialError={result.success ? null : result.error} profile={profile} />
}

export const dynamic = 'force-dynamic'
