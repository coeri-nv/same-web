/**
 * Monta a URL de redirect para o login quando a sessão expira (401).
 *
 * `?expired=1` faz a página exibir o aviso e limpar o cookie stale; o
 * callbackUrl (quando presente) restaura o destino após o re-login.
 */
export function buildLoginRedirectUrl(callbackUrl?: string): string {
  const params = new URLSearchParams({ expired: '1' })
  if (callbackUrl) {
    params.set('callbackUrl', callbackUrl)
  }
  return `/login?${params.toString()}`
}

/**
 * Extrai o destino (pathname + search) a partir do header `Referer` de uma
 * requisição do Next.
 *
 * Usado no redirect de 401 (sessão expirada/revogada) para preservar a tela
 * em que o usuário estava: o browser envia o Referer da página atual em
 * server actions e navegações (com `Referrer-Policy: strict-origin-when-
 * cross-origin`, requisições same-origin enviam a URL completa). Só aceita
 * referer da MESMA origem (mesmo host) — nunca um destino externo.
 *
 * Retorna `undefined` quando ausente, de outra origem ou inválido.
 */
export function getCallbackUrlFromReferer(
  referer: null | string | undefined,
  host: null | string | undefined,
): string | undefined {
  if (!referer) return undefined

  try {
    const url = new URL(referer)
    if (host && url.host !== host) return undefined

    const path = url.pathname + url.search
    return path.startsWith('/') ? path : undefined
  } catch {
    return undefined
  }
}

/**
 * Validação do callbackUrl usado no redirect pós-login.
 *
 * Previne open redirect: só aceita caminhos internos relativos à própria
 * origem (ex.: "/estudantes"). Rejeita URLs externas ("https://..."),
 * protocol-relative ("//host") e outros esquemas ("javascript:").
 *
 * Retorna `undefined` quando ausente ou inválido — o chamador deve usar o
 * destino padrão nesse caso.
 */
export function sanitizeCallbackUrl(
  callbackUrl: null | string | undefined,
  origin: string,
): string | undefined {
  if (!callbackUrl) return undefined

  const value = callbackUrl.trim()
  if (!value.startsWith('/')) return undefined

  try {
    const parsed = new URL(value, origin)
    if (parsed.origin !== origin) return undefined
  } catch {
    return undefined
  }

  return value
}
