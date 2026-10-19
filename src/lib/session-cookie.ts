/**
 * Nomes do cookie de sessão do Better Auth.
 *
 * O Better Auth aplica o prefixo `__Secure-` quando a aplicação roda em
 * produção sobre HTTPS (ver better-auth/dist/cookies). Como o frontend precisa
 * funcionar tanto em dev (HTTP, sem prefixo) quanto em produção (HTTPS, com
 * prefixo), toda leitura/limpeza deve considerar as duas variantes — nunca
 * assumir um único nome.
 *
 * Este módulo é isomórfico (sem `server-only`) para poder ser usado tanto no
 * proxy.ts (edge/middleware) quanto em Server Components, Route Handlers e
 * Server Actions.
 */
export const SESSION_COOKIE_NAME = 'better-auth.session_token'

export const SECURE_SESSION_COOKIE_NAME = `__Secure-${SESSION_COOKIE_NAME}`

/** Ambos os nomes, do mais específico (produção) para o mais genérico (dev). */
export const SESSION_COOKIE_NAMES = [SECURE_SESSION_COOKIE_NAME, SESSION_COOKIE_NAME] as const

type CookieReader = {
  get(name: string): undefined | { name: string; value: string }
}

/**
 * Retorna o cookie de sessão presente, preservando o nome exato encontrado
 * (com ou sem `__Secure-`) — importante ao repassá-lo ao backend, que espera
 * o mesmo nome que emitiu.
 */
export function getSessionCookie(store: CookieReader) {
  for (const name of SESSION_COOKIE_NAMES) {
    const cookie = store.get(name)
    if (cookie) return cookie
  }
  return undefined
}
