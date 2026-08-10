/**
 * Textos compartilhados do FallbackIndicator e FallbackLegend.
 *
 * Centraliza as mensagens exibidas quando uma data é calculada por aproximação,
 * para que tooltip e legenda nunca divirjam entre as páginas.
 */

// ── Tooltips do FallbackIndicator (coluna Aluno) ──────────────────────────

/** Fallback por meses — Risco de Prazo e Tempo de Integralização. */
export const TOOLTIP_FALLBACK_MATRICULA =
  'Data estimada pelo cálculo de meses (calendário acadêmico não disponível para esta matrícula)'

/** Match por tolerância — Risco de Prazo e Tempo de Integralização. */
export const TOOLTIP_TOLERANCIA_MATRICULA =
  'Data de ingresso no intervalo entre semestres (férias/recesso) — semestre mais próximo usado dentro da tolerância de ~2 meses'

/** Fallback por meses — Trancamentos. */
export const TOOLTIP_FALLBACK_TRANCAMENTO =
  'Período estimado de 12 meses (calendário acadêmico não disponível para este trancamento)'

/** Match por tolerância — Trancamentos. */
export const TOOLTIP_TOLERANCIA_TRANCAMENTO =
  'Data do trancamento no intervalo entre semestres (férias/recesso) — semestre mais próximo usado dentro da tolerância de ~2 meses'

// ── Props do FallbackLegend (ObservationCard) ─────────────────────────────

/** Texto do fallback por meses — Risco de Prazo e Tempo de Integralização. */
export const LEGEND_FALLBACK_TEXT_MATRICULA =
  'calendário acadêmico não disponível ou insuficiente — data estimada por meses (data de ingresso + N × 6 meses)'

/** Sujeito da data ancorada — Risco de Prazo e Tempo de Integralização. */
export const LEGEND_SUBJECT_MATRICULA = 'a data de ingresso'

/** Texto do fallback por meses — Trancamentos. */
export const LEGEND_FALLBACK_TEXT_TRANCAMENTO =
  'calendário acadêmico não disponível ou semestre não cadastrado — período estimado de 12 meses (~2 semestres)'

/** Sujeito da data ancorada — Trancamentos. */
export const LEGEND_SUBJECT_TRANCAMENTO = 'a data do trancamento'
