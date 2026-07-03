import type { Metadata } from 'next'

import { students } from '@/lib/mocks/students'

import { StudentProfileContent } from './student-profile-content'

export default async function EstudanteProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <StudentProfileContent id={id} />
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const student = students.find((s) => s.id === id)

  return {
    title: student?.nome_estudante ?? 'Perfil do Estudante',
  }
}
