export const apiRoutes = {
  calendarios: '/calendarios',
  curso: '/cursos',
  estudante: '/estudantes',
  frequencias: '/frequencias',
  health: '/health',
  importacoesFrequencias: '/importacoes/frequencias',
  importacoesMatriculas: '/importacoes/matriculas',
  manutencaoCalendarios: '/manutencao/calendarios',
  manutencaoCursos: '/manutencao/cursos',
  manutencaoEstudantes: '/manutencao/estudantes',
} as const

export const dynamicApiRoutes = {
  calendariosPorId: (id: string) => `/calendarios/${encodeURIComponent(id)}`,
  cursoPorId: (id: string) => `/cursos/${encodeURIComponent(id)}`,
  estudantePorId: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
