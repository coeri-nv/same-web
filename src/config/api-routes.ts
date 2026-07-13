export const apiRoutes = {
  curso: '/cursos',
  estudante: '/estudantes',
} as const

export const dynamicApiRoutes = {
  estudantePorId: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
