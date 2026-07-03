import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import type { Student, StudentEnrollment } from '@/types'

/**
 * Represents a single flattened row from a student's academic bonds (vínculos).
 * A student with multiple vínculos produces multiple rows.
 */
export interface StudentVinculoRow {
  rowKey: string
  student: Student
  vinculo: StudentEnrollment
}

// ---------------------------------------------------------------------------
// Student vínculo helpers
// ---------------------------------------------------------------------------

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Flattens students into one row per vínculo.
 * Students without vínculos produce a single fallback row using deprecated top-level fields.
 */
export function flattenStudentVinculos(students: Student[]): StudentVinculoRow[] {
  const rows: StudentVinculoRow[] = []

  for (const student of students) {
    const vinculos = student.vinculos?.length ? student.vinculos : []

    if (vinculos.length === 0) {
      rows.push({
        rowKey: `${student.id}-fallback`,
        student,
        vinculo: {
          atividade_complementar: student.atividade_complementar,
          coordenacao: student.coordenacao,
          curso: student.curso,
          cursoId: student.cursoId,
          data_de_ingresso: student.data_de_ingresso,
          data_provavel_conclusao: student.data_provavel_conclusao,
          estagio: student.estagio,
          id: `${student.id}-fallback`,
          integralizacao_porcentagem_disciplinas: student.integralizacao_porcentagem_disciplinas,
          matriz_de_vinculo: student.matriz_de_vinculo,
          periodo_entrada: student.periodo_entrada,
          polo: student.polo,
          situacao: student.situacao,
          tcc: student.tcc,
          ultima_modificacao_status: student.ultima_modificacao_status,
        },
      })
      continue
    }

    for (const vinculo of vinculos) {
      rows.push({
        rowKey: `${student.id}-${vinculo.id}`,
        student,
        vinculo,
      })
    }
  }

  return rows
}

/**
 * Checks if a student has any vínculo that matches the given course name.
 * If courseName is 'all', always returns true.
 */
export function studentHasCourse(student: Student, courseName: string): boolean {
  if (courseName === 'all') return true
  if (!student.vinculos || student.vinculos.length === 0) {
    return student.curso === courseName
  }
  return student.vinculos.some((v) => v.curso === courseName)
}
