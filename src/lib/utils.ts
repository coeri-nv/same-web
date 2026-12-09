import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import type {
  ApiCursoDTO as Curso,
  ApiEstudanteDTO as Student,
  ApiMatriculaDTO as StudentEnrollment,
} from '@/types/api'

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
 * Counts distinct courses by name.
 *
 * O mesmo curso pode ter várias linhas no banco quando o projeto pedagógico
 * é atualizado (Cód. Matriz diferente). Para contagem, todas valem como o
 * mesmo curso — a matriz é apenas a versão do currículo.
 */
export function countUniqueCursos(cursos: Curso[]): number {
  const nomes = new Set<string>()

  for (const curso of cursos) {
    nomes.add(curso.nome.trim().toLowerCase())
  }

  return nomes.size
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
 * Formats a Date object to Brazilian Portuguese locale (DD/MM/YYYY).
 *
 * @example
 * formatDate(new Date(2024, 0, 5)) // "05/01/2024"
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ---------------------------------------------------------------------------
// Student vínculo helpers
// ---------------------------------------------------------------------------

/**
 * Converts a number of days into a human-readable Portuguese string.
 *
 * @param days - The number of days (can be 0 or negative).
 * @param zeroText - Custom text when days <= 0 (default: "Hoje").
 *
 * @example
 * formatDays(0)                     // "Hoje"
 * formatDays(1)                     // "1 dia"
 * formatDays(15)                    // "15 dias"
 * formatDays(45)                    // "1 mês e 15 dias"
 * formatDays(60)                    // "2 meses"
 * formatDays(0, '0 dias')           // "0 dias"
 */
export function formatDays(days: number, zeroText = 'Hoje'): string {
  if (days <= 0) return zeroText
  if (days === 1) return '1 dia'
  if (days < 30) return `${days} dias`

  const months = Math.floor(days / 30)
  const remainingDays = days % 30

  if (months === 1 && remainingDays === 0) return '1 mês'
  if (remainingDays === 0) return `${months} meses`
  if (months === 1) return `1 mês e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
  return `${months} meses e ${remainingDays} dia${remainingDays > 1 ? 's' : ''}`
}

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
 * Calculates and formats a percentage value with protection against division by zero.
 *
 * @param value - The partial value (numerator)
 * @param total - The total value (denominator)
 * @param decimals - Number of decimal places used for rounding (default: 0)
 * @returns Formatted percentage string in pt-BR with "%" sign, or "0%" if total is 0.
 *
 * @example
 * formatPercent(70, 10000, 1)    // "0,7%"
 * formatPercent(350, 1000)       // "35%"
 * formatPercent(0, 100)          // "0%"
 * formatPercent(50, 0)           // "0%"  (divisão por zero safe)
 */
export function formatPercent(value: number, total: number, decimals = 0): string {
  if (total <= 0) return '0%'
  return formatPercentValue((value / total) * 100, decimals)
}

/**
 * Formats a percentage value (0–100) in Brazilian Portuguese locale.
 * - Decimal separator: `,`
 * - Appends the `%` sign
 * - Strips trailing zeros after the decimal separator (e.g. 35,0 → 35)
 *
 * @param value - The percentage value (e.g. 45.5 for 45,5%)
 * @param decimals - Number of decimal places used for rounding (default: 0)
 *
 * @example
 * formatPercentValue(35)       // "35%"
 * formatPercentValue(45.48, 1) // "45,5%"
 * formatPercentValue(0.7, 1)   // "0,7%"
 * formatPercentValue(100)      // "100%"
 */
export function formatPercentValue(value: number, decimals = 0): string {
  const fixed = value.toFixed(decimals)
  const [intPart, decPart] = fixed.split('.')
  if (decPart === undefined) return `${intPart}%`
  const trimmedDec = decPart.replace(/0+$/, '')
  return trimmedDec ? `${intPart},${trimmedDec}%` : `${intPart}%`
}

// ---------------------------------------------------------------------------
// Acompanhamento de TCC / estágio / atividades complementares
// ---------------------------------------------------------------------------

/**
 * Palavras que indicam acompanhamento concluído. O texto é livre (vem da
 * planilha), então a classificação é heurística e sempre em minúsculas e sem
 * acentos.
 */
const STATUS_CONCLUIDO_TOKENS = ['conclu', 'aprov', 'cumprid', 'dispens']

/** Palavras que indicam acompanhamento em andamento. */
const STATUS_EM_ANDAMENTO_TOKENS = ['em curso', 'andamento', 'cursando']

export type StatusTone = 'concluido' | 'emAndamento' | 'neutro'

/**
 * Classifica o texto de acompanhamento em um tom visual:
 * - `concluido` → etapa concluída/aprovada/dispensada;
 * - `emAndamento` → etapa em curso/andamento;
 * - `neutro` → vazio ou texto sem correspondência.
 */
export function getStatusTone(value: null | string | undefined): StatusTone {
  const texto = normalizeStatusText(value)
  if (!texto) return 'neutro'
  if (isStatusConcluido(texto)) return 'concluido'
  if (STATUS_EM_ANDAMENTO_TOKENS.some((token) => texto.includes(token))) return 'emAndamento'
  return 'neutro'
}

/**
 * Indica se o texto de acompanhamento representa uma etapa concluída
 * (ex.: "Concluído", "Aprovado por Nota", "Atividade cumprida", "Dispensado").
 * Valores nulos/vazios são considerados pendentes.
 */
export function isStatusConcluido(value: null | string | undefined): boolean {
  const texto = normalizeStatusText(value)
  if (!texto) return false
  return STATUS_CONCLUIDO_TOKENS.some((token) => texto.includes(token))
}

/**
 * Rótulo de um curso nos seletores de filtro, incluindo o código da matriz de
 * vínculo. O mesmo curso pode ter várias matrizes (projeto pedagógico
 * atualizado), e o código é o que as distingue.
 *
 * @example
 * rotuloCursoComMatriz({ nome: 'Direito', matrizVinculo: 12424 })
 * // "Direito (Matriz 12424)"
 */
export function rotuloCursoComMatriz(curso: Pick<Curso, 'matrizVinculo' | 'nome'>): string {
  return `${curso.nome} (Matriz ${curso.matrizVinculo})`
}

/**
 * Checks if a student has any matrícula that matches the given course name.
 * If courseName is 'all', always returns true.
 */
export function studentHasCourse(student: Student, courseName: string): boolean {
  if (courseName === 'all') return true
  return student.matriculas.some((m) => m.curso.nome === courseName)
}

function normalizeStatusText(value: null | string | undefined): string {
  if (!value) return ''
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}
