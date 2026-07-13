export const routes = {
  calendarios: '/calendarios',
  concluintes: '/concluintes',
  cursos: '/cursos',
  dashboard: '/dashboard',
  estudantes: '/estudantes',
  home: '/',
  importacoes: '/importacoes',
  riscoDePrazo: '/risco-de-prazo',
  sistemaIndisponivel: '/sistema-indisponivel',
  tempoIntegralizacao: '/tempo-integralizacao',
  trancamentos: '/trancamentos',
} as const

export const dynamicRoutes = {
  estudante: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
