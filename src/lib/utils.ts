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
// Number formatting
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

// ---------------------------------------------------------------------------
// Student vínculo helpers
// ---------------------------------------------------------------------------

/**
 * Formats a number using Brazilian Portuguese locale (pt-BR).
 * - Thousands separator: `.`
 * - Decimal separator: `,`
 *
 * @example
 * formatNumber(1500)      // "1.500"
 * formatNumber(23000)     // "23.000"
 * formatNumber(75.5)      // "75,5"
 * formatNumber(0)         // "0"
 */
export function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR')
}

/**
 * Formats a number or returns the string as-is.
 * Useful for props typed as `number | string`.
 */
export function formatNumberOrString(value: number | string): string {
  return typeof value === 'number' ? formatNumber(value) : value
}

/**
 * Checks if a student has any matrícula that matches the given course name.
 * If courseName is 'all', always returns true.
 */
export function studentHasCourse(student: Student, courseName: string): boolean {
  if (courseName === 'all') return true
  return student.matriculas.some((m) => m.curso.nome === courseName)
}
