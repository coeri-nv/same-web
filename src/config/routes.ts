export const routes = {
  aceitarConvite: '/aceitar-convite',
  calendarios: '/calendarios',
  concluintes: '/concluintes',
  cursos: '/cursos',
  dashboard: '/dashboard',
  estagios: '/estagios',
  estudantes: '/estudantes',
  frequencias: '/frequencias',
  home: '/',
  importacoes: '/importacoes',
  login: '/login',
  manutencao: '/manutencao',
  perfil: '/perfil',
  riscoDePrazo: '/risco-de-prazo',
  tempoIntegralizacao: '/tempo-integralizacao',
  trancamentos: '/trancamentos',
  usuarios: '/usuarios',
} as const

/**
 * Rotas que dependem da identidade da sessão para saber "de quem" são os
 * dados (perfil, senha, exclusão da própria conta). Sem sessão, o backend
 * responde 401 — no modo sem autenticação elas não têm como funcionar.
 */
const sessionRoutes = [routes.perfil] as const

export function requiresSession(pathname: string): boolean {
  return sessionRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`))
}

export const dynamicRoutes = {
  estudante: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
}
