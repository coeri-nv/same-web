export const apiRoutes = {
  curso: '/cursos',
  estudante: '/estudantes',
} as const

export const dynamicApiRoutes = {
  cursoPorId: (id: string) => `/cursos/${encodeURIComponent(id)}`,
  estudantePorId: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
