import type { NextRequest } from 'next/server'

import { NextResponse } from 'next/server'

import { SESSION_COOKIE_NAMES } from '@/lib/session-cookie'

/**
 * Proxy do Better Auth.
 *
 * O navegador fala apenas com o Next.js (mesma origem); este route handler
 * repassa as requisições `/api/auth/*` para o backend (BACKEND_API_URL) e
 * devolve a resposta — incluindo os cookies de sessão (Set-Cookie) — para o
 * domínio do frontend. Assim a sessão do Better Auth fica no domínio do app.
 *
 * A proteção CSRF continua no backend: o navegador envia o header Origin
 * (http://localhost:3000), que está em BETTER_AUTH_TRUSTED_ORIGINS.
 *
 * IP real do cliente: repassado via `x-forwarded-for` para que o rate limit
 * do backend (por IP) funcione atrás do proxy. Só é repassado quando vem de
 * um reverse proxy confiável (x-real-ip — convenção de nginx; o navegador não
 * envia). Em dev (sem reverse proxy) o header não existe e o backend usa o IP
 * do socket.
 *
 * Sign-out resiliente: se o backend estiver fora do ar, ou responder erro 4xx
 * (ex.: 403 INVALID_ORIGIN — a origem não está em BETTER_AUTH_TRUSTED_ORIGINS)
 * ou 5xx durante um logout, o cookie de sessão é limpo mesmo assim — o usuário
 * não fica "preso logado". Sem isso, o cookie remanescente faz o proxy.ts
 * rebater /login → / e o usuário fica em loop, impossibilitado de sair. A
 * sessão no servidor não é revogada nesses casos, mas expira naturalmente
 * (24h/7d).
 */

const BACKEND_URL = process.env.BACKEND_API_URL ?? ''

/**
 * Resposta de sucesso do sign-out com o cookie local expirado (Max-Age=0).
 *
 * Limpa as duas variantes do nome do cookie (`__Secure-` e sem prefixo): o
 * navegador pode estar guardando qualquer uma delas conforme o ambiente em
 * que a sessão foi criada, e um cookie remanescente manteria o usuário
 * "logado" para o proxy. O atributo `Secure` acompanha o prefixo — sem ele o
 * navegador recusa o `Set-Cookie` de um cookie `__Secure-`.
 */
function clearSessionCookie(): NextResponse {
  const response = NextResponse.json({ success: true }, { status: 200 })
  for (const name of SESSION_COOKIE_NAMES) {
    response.cookies.set(name, '', {
      httpOnly: true,
      maxAge: 0,
      path: '/',
      sameSite: 'lax',
      secure: name.startsWith('__Secure-'),
    })
  }
  return response
}

async function proxy(request: NextRequest): Promise<NextResponse> {
  if (!BACKEND_URL) {
    return NextResponse.json(
      {
        error: {
          code: 'BACKEND_UNAVAILABLE',
          message: 'BACKEND_API_URL não configurada',
          statusCode: 503,
        },
      },
      { status: 503 },
    )
  }

  const url = `${BACKEND_URL}${request.nextUrl.pathname}${request.nextUrl.search}`
  const isSignOut = request.nextUrl.pathname.endsWith('/sign-out')

  // Repassa os headers do navegador (inclui cookies e Origin)
  const headers = new Headers(request.headers)
  headers.delete('host')
  headers.delete('connection')
  headers.delete('content-length')

  // IP real do cliente: só repassa o que veio de um reverse proxy confiável.
  // O navegador pode falsificar X-Forwarded-For — repassá-lo anularia o rate
  // limit por IP do backend (que confia no XFF vindo de conexões loopback,
  // como esta). Usa-se x-real-ip (convenção de nginx/reverse proxy; o
  // navegador não envia). Sem x-real-ip (ex.: dev, Next exposto direto) o XFF
  // não é repassado e o backend usa o IP do socket.
  const realIp = request.headers.get('x-real-ip')
  headers.delete('x-forwarded-for')
  headers.delete('x-real-ip')
  if (realIp) {
    headers.set('x-forwarded-for', realIp.trim())
  }

  const body =
    request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer()

  let backendResponse: Response
  try {
    backendResponse = await fetch(url, {
      body,
      cache: 'no-store',
      headers,
      method: request.method,
      redirect: 'manual',
    })
  } catch {
    // Backend fora do ar. No sign-out, limpa o cookie local mesmo assim —
    // o usuário consegue sair; nos demais endpoints, 503 reconhecível.
    if (isSignOut) {
      return clearSessionCookie()
    }
    return NextResponse.json(
      {
        error: {
          code: 'BACKEND_UNAVAILABLE',
          message: 'Serviço de autenticação indisponível. Tente novamente em instantes.',
          statusCode: 503,
        },
      },
      { status: 503 },
    )
  }

  // Backend respondeu erro no sign-out (ex.: DB fora, 403 CSRF/origem não
  // confiável, 401 de sessão inexistente): limpa o cookie local e responde
  // sucesso — o logout nunca fica travado no erro do servidor (a revogação
  // vai acontecer por expiração; localmente o cookie não pode permanecer,
  // senão o proxy.ts cria loop de redirect entre / e /login).
  if (isSignOut && backendResponse.status >= 400) {
    return clearSessionCookie()
  }

  // Copia os headers da resposta, preservando múltiplos Set-Cookie
  // (getSetCookie() não está disponível em todas as versões do Node)
  const responseHeaders = new Headers()
  for (const [key, value] of backendResponse.headers.entries()) {
    if (key.toLowerCase() !== 'set-cookie') {
      responseHeaders.set(key, value)
    }
  }

  const getSetCookie = backendResponse.headers.getSetCookie
  const setCookies =
    typeof getSetCookie === 'function'
      ? getSetCookie.call(backendResponse.headers)
      : ([backendResponse.headers.get('set-cookie')].filter(Boolean) as string[])

  for (const cookie of setCookies) {
    responseHeaders.append('set-cookie', cookie)
  }

  return new NextResponse(backendResponse.body, {
    headers: responseHeaders,
    status: backendResponse.status,
    statusText: backendResponse.statusText,
  })
}

export const DELETE = proxy
export const GET = proxy
export const PATCH = proxy
export const POST = proxy
export const PUT = proxy
