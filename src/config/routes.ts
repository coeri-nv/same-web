export const routes = {
  calendarios: '/calendarios',
  concluintes: '/concluintes',
  cursos: '/cursos',
  dashboard: '/dashboard',
  estudantes: '/estudantes',
  home: '/',
  importacoes: '/importacoes',
  manutencao: '/manutencao',
  riscoDePrazo: '/risco-de-prazo',
  tempoIntegralizacao: '/tempo-integralizacao',
  trancamentos: '/trancamentos',
} as const

export const dynamicRoutes = {
  estudante: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
