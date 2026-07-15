export const apiRoutes = {
  calendarios: '/calendarios',
  curso: '/cursos',
  estudante: '/estudantes',
  health: '/health',
} as const

export const dynamicApiRoutes = {
  calendariosPorId: (id: string) => `/calendarios/${encodeURIComponent(id)}`,
  cursoPorId: (id: string) => `/cursos/${encodeURIComponent(id)}`,
  estudantePorId: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
