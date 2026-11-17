export const apiRoutes = {
  calendarios: '/calendarios',
  convites: '/convites',
  convitesAceitar: '/convites/aceitar',
  convitesPendente: '/convites/pendente',
  curso: '/cursos',
  estagio: '/estagios',
  estudante: '/estudantes',
  frequencias: '/frequencias',
  health: '/health',
  importacoesEstagios: '/importacoes/estagios',
  importacoesFrequencias: '/importacoes/frequencias',
  importacoesMatriculas: '/importacoes/matriculas',
  manutencaoCalendarios: '/manutencao/calendarios',
  manutencaoCursos: '/manutencao/cursos',
  manutencaoSistema: '/manutencao/sistema',
  perfil: '/perfil',
  perfilSenha: '/perfil/senha',
  usuarios: '/usuarios',
} as const

export const dynamicApiRoutes = {
  calendariosPorId: (id: string) => `/calendarios/${encodeURIComponent(id)}`,
  convitePorId: (id: string) => `/convites/${encodeURIComponent(id)}`,
  conviteReenviarPorId: (id: string) => `/convites/${encodeURIComponent(id)}/reenviar`,
  cursoPorId: (id: string) => `/cursos/${encodeURIComponent(id)}`,
  estudantePorId: (id: string) => `/estudantes/${encodeURIComponent(id)}`,
  usuarioPorId: (id: string) => `/usuarios/${encodeURIComponent(id)}`,
}
