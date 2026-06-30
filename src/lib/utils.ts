import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import type { Student } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns a comma-separated string of unique course names from the student's vínculos.
 * Falls back to the deprecated top-level `curso` field if no vínculos exist.
 */
export function getStudentCourses(student: Student): string {
  if (!student.vinculos || student.vinculos.length === 0) {
    return student.curso
  }
  const uniqueCourses = [...new Set(student.vinculos.map((v) => v.curso))]
  return uniqueCourses.join(', ')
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
