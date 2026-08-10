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
  /**
   * True when the reference date was matched to a semester via the ~2 month
   * tolerance (it fell in a gap between semesters) instead of an exact range.
   */
  usedTolerance: boolean
}

/**
 * Result of a calendar-based semester lookup.
 */
export interface SemestreMatchResult {
  /** The matched semester */
  semestre: CalendarioSemestre
  /**
   * True when the date did not fall inside any semester and was matched to the
   * nearest semester start within the ~2 month tolerance (school recess gap).
   */
  usedTolerance: boolean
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
    return {
      endDate: null,
      error: 'Nenhum semestre cadastrado no calendário',
      semestreNome: null,
      usedTolerance: false,
    }
  }

  // Sort semesters by name (YYYY/P) which is naturally chronological
  const sortedSemestres = [...semestres].sort((a, b) => a.nome.localeCompare(b.nome))

  // Find the semester that contains the reference date
  const match = findSemestreByDate(date, sortedSemestres)

  if (!match) {
    return {
      endDate: null,
      error: 'Semestre de ingresso não encontrado no calendário',
      semestreNome: null,
      usedTolerance: false,
    }
  }

  const { semestre: matchingSemestre, usedTolerance } = match

  const matchingIndex = sortedSemestres.indexOf(matchingSemestre)
  const targetIndex = matchingIndex + nSemestersAhead - 1 // -1 because we want the Nth semester, not N after

  if (targetIndex >= sortedSemestres.length) {
    return {
      endDate: null,
      error: 'Calendário não possui semestres suficientes para o prazo do curso',
      semestreNome: null,
      usedTolerance,
    }
  }

  // Validate that all semesters in between are sequential (no gaps)
  for (let i = matchingIndex; i < targetIndex; i++) {
    if (!isSequentialSemestre(sortedSemestres[i].nome, sortedSemestres[i + 1].nome)) {
      return {
        endDate: null,
        error: `Semestre ${sortedSemestres[i].nome} → ${sortedSemestres[i + 1].nome} não é sequencial. Cadastre o semestre faltante no calendário.`,
        semestreNome: null,
        usedTolerance,
      }
    }
  }

  const targetSemestre = sortedSemestres[targetIndex]
  const endDate = new Date(toDateOnly(targetSemestre.data_fim) + 'T12:00:00')

  return {
    endDate,
    error: null,
    semestreNome: targetSemestre.nome,
    usedTolerance,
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
 * Returns a `SemestreMatchResult` where `usedTolerance` is `true` when the
 * match came from the tolerance path (step 2), `false` for an exact match.
 *
 * Skips semesters with anomalous durations (< 30 days).
 */
export function findSemestreByDate(
  date: Date,
  semestres: CalendarioSemestre[],
): SemestreMatchResult | undefined {
  // 1. Exact range match: date falls within a semester's period
  for (const s of semestres) {
    if (!isValidSemestre(s)) continue
    const inicio = new Date(toDateOnly(s.data_inicio) + 'T12:00:00')
    const fim = new Date(toDateOnly(s.data_fim) + 'T12:00:00')
    if (date >= inicio && date <= fim) {
      return { semestre: s, usedTolerance: false }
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

  if (!bestMatch) return undefined

  return { semestre: bestMatch, usedTolerance: true }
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

/** Duração mínima de um semestre válido (dias). */
export const SEMESTRE_MIN_DURATION_DAYS = 30

/**
 * Check if the period between two dates meets the minimum semester duration.
 *
 * @example
 * hasSemestreMinDuration('2026-03-01', '2026-03-31') // true (exatamente 30 dias)
 * hasSemestreMinDuration('2026-03-01', '2026-03-15') // false
 */
export function hasSemestreMinDuration(dataInicio: string, dataFim: string): boolean {
  const inicio = new Date(toDateOnly(dataInicio) + 'T12:00:00')
  const fim = new Date(toDateOnly(dataFim) + 'T12:00:00')
  const duration = (fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
  return duration >= SEMESTRE_MIN_DURATION_DAYS
}

/**
 * Check if a semester has a plausible duration (>= 30 days).
 */
export function isValidSemestre(s: CalendarioSemestre): boolean {
  return hasSemestreMinDuration(s.data_inicio, s.data_fim)
}

/**
 * Normalize a date string to YYYY-MM-DD (strip any time component).
 */
export function toDateOnly(dateStr: string): string {
  return dateStr.split('T')[0]
}
