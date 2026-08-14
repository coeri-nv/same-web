'use client'

import { Eye } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { dynamicRoutes } from '@/config/routes'

interface ViewStudentButtonProps {
  /** Id da matrícula para abrir o perfil já na aba correspondente (?matricula=) */
  matriculaId?: string
  studentId: string
}

/**
 * Icon button that links to the student's profile page with a tooltip.
 * When `matriculaId` is provided, the profile opens already on that matrícula tab.
 *
 * @example
 * <ViewStudentButton matriculaId={row.matricula.id} studentId={row.student.id} />
 */
export function ViewStudentButton({ matriculaId, studentId }: ViewStudentButtonProps) {
  const href = matriculaId
    ? `${dynamicRoutes.estudante(studentId)}?matricula=${encodeURIComponent(matriculaId)}`
    : dynamicRoutes.estudante(studentId)

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button asChild className="size-8" size="icon" variant="ghost">
            <Link href={href}>
              <Eye className="size-3.5" />
              <span className="sr-only">Visualizar perfil do estudante</span>
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Visualizar perfil do estudante</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
