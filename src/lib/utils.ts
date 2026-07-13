import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import type { ApiEstudanteDTO as Student, ApiMatriculaDTO as StudentEnrollment } from '@/types/api'

/**
 * Represents a single flattened row from a student's academic bonds (matrículas/vínculos).
 * A student with multiple matrículas produces multiple rows.
 */
export interface StudentVinculoRow {
  /** Unique key for this row (studentId + matriculaId) */
  rowKey: string
  /** Reference back to the parent student */
  student: Student
  /** The specific matrícula/enrollment this row represents */
  vinculo: StudentEnrollment
}

// ---------------------------------------------------------------------------
// Student vínculo helpers
// ---------------------------------------------------------------------------

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Flattens students into one row per matrícula.
 * Students without matrículas are skipped.
 */
export function flattenStudentVinculos(students: Student[]): StudentVinculoRow[] {
  const rows: StudentVinculoRow[] = []

  for (const student of students) {
    for (const matricula of student.matriculas) {
      rows.push({
        rowKey: `${student.id}-${matricula.id}`,
        student,
        vinculo: matricula,
      })
    }
  }

  return rows
}

/**
 * Checks if a student has any matrícula that matches the given course name.
 * If courseName is 'all', always returns true.
 */
export function studentHasCourse(student: Student, courseName: string): boolean {
  if (courseName === 'all') return true
  return student.matriculas.some((m) => m.curso.nome === courseName)
}
