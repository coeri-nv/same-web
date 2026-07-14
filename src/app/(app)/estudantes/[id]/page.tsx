import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { fetchStudentByIdAction } from '@/lib/actions/students'

import { StudentProfileContent } from './student-profile-content'

export default async function EstudanteProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const result = await fetchStudentByIdAction(id)

  if (!result.success) {
    return <StudentProfileContent fetchError student={null} />
  }

  if (!result.data) {
    notFound()
  }

  return <StudentProfileContent fetchError={false} student={result.data} />
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params

  const result = await fetchStudentByIdAction(id)

  if (result.success && result.data) {
    return { title: result.data.nome }
  }

  return { title: 'Perfil do Estudante' }
}

export const dynamic = 'force-dynamic'
