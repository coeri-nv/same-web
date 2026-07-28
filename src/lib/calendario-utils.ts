import type { CalendarioSemestre } from '@/types'

/** Tolerância de ~2 meses para gaps entre semestres (férias, recesso) */
export const SEMESTRE_TOLERANCE_MS = 2 * 30 * 24 * 60 * 60 * 1000

/**
 * Result of a calendar-based semester calculation.
 */
export interface SemesterAdvanceResult {
  /** The end date of the target semester, or null if calculation failed */
  endDate: Date | null
  /** Error message if calculation failed, null if successful */
  error: null | string
  /** Name of the target semester (e.g. "2026/2"), or null if failed */
  semestreNome: null | string
}

/**
 * Find the semester that is `nSemestersAhead` after the semester containing `date`.
 *
 * @param date - The reference date (e.g. dataIngresso)
 * @param semestres - All calendar semesters (will be sorted internally)
 * @param nSemestersAhead - How many semesters to advance
 * @returns The result with end date of the target semester, or error info
 *
 * @example
 * // If student entered in 2024/1 and course is 8 semesters:
 * advanceSemesters(dataIngresso, semestres, 8)
 * // → { endDate: <end of 2025/2>, semestreNome: "2025/2", error: null }
 */
export function advanceSemesters(
  date: Date,
  semestres: CalendarioSemestre[],
  nSemestersAhead: number,
): SemesterAdvanceResult {
  if (semestres.length === 0) {
    return { endDate: null, error: 'Nenhum semestre cadastrado no calendário', semestreNome: null }
  }

  // Sort semesters by name (YYYY/P) which is naturally chronological
  const sortedSemestres = [...semestres].sort((a, b) => a.nome.localeCompare(b.nome))

  // Find the semester that contains the reference date
  const matchingSemestre = findSemestreByDate(date, sortedSemestres)

  if (!matchingSemestre) {
    return {
      endDate: null,
      error: 'Semestre de ingresso não encontrado no calendário',
      semestreNome: null,
    }
  }

  const matchingIndex = sortedSemestres.indexOf(matchingSemestre)
  const targetIndex = matchingIndex + nSemestersAhead - 1 // -1 because we want the Nth semester, not N after

  if (targetIndex >= sortedSemestres.length) {
    return {
      endDate: null,
      error: 'Calendário não possui semestres suficientes para o prazo do curso',
      semestreNome: null,
    }
  }

  // Validate that all semesters in between are sequential (no gaps)
  for (let i = matchingIndex; i < targetIndex; i++) {
    if (!isSequentialSemestre(sortedSemestres[i].nome, sortedSemestres[i + 1].nome)) {
      return {
        endDate: null,
        error: `Semestre ${sortedSemestres[i].nome} → ${sortedSemestres[i + 1].nome} não é sequencial. Cadastre o semestre faltante no calendário.`,
        semestreNome: null,
      }
    }
  }

  const targetSemestre = sortedSemestres[targetIndex]
  const endDate = new Date(toDateOnly(targetSemestre.data_fim) + 'T12:00:00')

  return {
    endDate,
    error: null,
    semestreNome: targetSemestre.nome,
  }
}

/**
 * Find the semester associated with a given date.
 *
 * 1. First, tries to find a semester whose date range (dataInicio → dataFim)
 *    **exactly contains** the date — this is the ideal match.
 * 2. If the date falls in a gap between semesters (e.g. school holidays),
 *    looks for the nearest semester whose start date is within ~2 meses
 *    da data (tolerância para gaps de férias escolares).
 *
 * Skips semesters with anomalous durations (< 30 days).
 */
export function findSemestreByDate(
  date: Date,
  semestres: CalendarioSemestre[],
): CalendarioSemestre | undefined {
  // 1. Exact range match: date falls within a semester's period
  for (const s of semestres) {
    if (!isValidSemestre(s)) continue
    const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
    const fim = new Date(toDateOnly(s.data_fim) + 'T12:00:00')
    if (date >= inicio && date <= fim) {
      return s
    }
  }

  // 2. No exact match — date is in a gap between semesters.
  //    Find the nearest semester (forward or backward) within ~2 months.
  let bestMatch: CalendarioSemestre | undefined
  let bestDiff = Infinity

  for (const s of semestres) {
    if (!isValidSemestre(s)) continue
    const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
    const diff = Math.abs(date.getTime() - inicio.getTime())
    if (diff <= SEMESTRE_TOLERANCE_MS && diff < bestDiff) {
      bestMatch = s
      bestDiff = diff
    }
  }

  return bestMatch
}

/**
 * Check if `next` is the immediate sequential semester after `current`.
 *
 * Formato esperado: YYYY/P (ex: 2026/1, 2026/2)
 *
 * @example
 * isSequentialSemestre('2026/1', '2026/2') // true
 * isSequentialSemestre('2026/2', '2027/1') // true
 * isSequentialSemestre('2026/1', '2027/1') // false
 */
export function isSequentialSemestre(current: string, next: string): boolean {
  const [yearStr, periodStr] = current.split('/')
  const year = Number.parseInt(yearStr, 10)
  const period = Number.parseInt(periodStr, 10)

  if (period === 1) {
    // YYYY/1 → YYYY/2
    return next === `${year}/2`
  }

  if (period === 2) {
    // YYYY/2 → (YYYY+1)/1
    return next === `${year + 1}/1`
  }

  return false
}

/**
 * Check if a semester has a plausible duration (>= 30 days).
 */
export function isValidSemestre(s: CalendarioSemestre): boolean {
  const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
  const fim = new Date(toDateOnly(s.data_fim) + 'T12:00:00')
  const duration = (fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
  return duration >= 30
}

/**
 * Normalize a date string to YYYY-MM-DD (strip any time component).
 */
export function toDateOnly(dateStr: string): string {
  return dateStr.split('T')[0]
}
