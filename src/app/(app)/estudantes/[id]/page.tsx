import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import type { ApiEstudanteDTO, ApiResponse } from '@/types/api'

import { apiRoutes, dynamicApiRoutes } from '@/config/api-routes'
import { serverApi } from '@/lib/api-server'
import { mapApiEstudanteToStudent } from '@/lib/mappers'

import { StudentProfileContent } from './student-profile-content'

export default async function EstudanteProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const student = await fetchStudent(id)

  if (!student) notFound()

  return <StudentProfileContent student={student} />
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params

  const student = await fetchStudentDto(id)

  return {
    title: student?.nome ?? 'Perfil do Estudante',
  }
}

async function fetchStudent(id: string) {
  const dto = await fetchStudentDto(id)

  if (!dto?.matriculas.length) return null

  // TODO: Usado apenas para compatibilidade, remover depois que o front-end for atualizado para usar o DTO diretamente
  return mapApiEstudanteToStudent(dto)
}

async function fetchStudentDto(id: string): Promise<ApiEstudanteDTO | null> {
  const result = await serverApi.get<ApiResponse<ApiEstudanteDTO>>(
    dynamicApiRoutes.estudantePorId(id),
    { cache: 'no-store' },
  )

  if (result.ok && result.data) {
    return result.data.data
  }

  const listResult = await serverApi.get<ApiResponse<ApiEstudanteDTO[]>>(apiRoutes.estudante, {
    cache: 'no-store',
  })

  if (!listResult.ok || !listResult.data) return null

  return listResult.data.data.find((student) => student.id === id) ?? null
}

export const dynamic = 'force-dynamic'
