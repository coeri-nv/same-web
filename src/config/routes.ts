export const routes = {
  buscaAtiva: '/busca-ativa',
  calendarios: '/calendarios',
  concluintes: '/concluintes',
  cursos: '/cursos',
  dashboard: '/dashboard',
  estudantes: '/estudantes',
  home: '/',
  importacoes: '/importacoes',
  integralizacao: '/integralizacao',
  jubilamentos: '/jubilamentos',
  trancamentos: '/trancamentos',
} as const

export const dynamicRoutes = {
  estudante: (id: number | string) => `/estudantes/${id}`,
}
