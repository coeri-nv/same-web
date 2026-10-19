import type { NextRequest } from 'next/server'

import { NextResponse } from 'next/server'

import { requiresSession, routes } from '@/config/routes'
import { isAuthDisabled } from '@/lib/auth-config'
import { getSessionCookie } from '@/lib/session-cookie'

/**
 * Proteção de rotas (camada leve) — arquivo `proxy.ts` (Next.js 16).
 *
 * Verifica apenas a PRESENÇA do cookie de sessão do Better Auth (com ou sem
 * o prefixo `__Secure-` de produção). A validação real (token válido/não
 * expirado + role) acontece no backend, que responde 401 — nesse caso o
 * repasse em lib/api-server.ts redireciona para /login.
 *
 * Com `NEXT_PUBLIC_DISABLE_AUTH=true` (ver lib/auth-config.ts) o proxy não
 * bloqueia nada: libera as rotas protegidas sem sessão e manda /login para /.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Autenticação desabilitada por env (NEXT_PUBLIC_DISABLE_AUTH=true):
  // libera todas as rotas e manda /login direto para o app — não faz sentido
  // exibir o formulário quando não há sessão a estabelecer.
  if (isAuthDisabled()) {
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/', request.url))
    }

    // Rotas que dependem de identidade (ex.: /perfil) não têm como funcionar
    // sem sessão — o backend responde 401 em todas as operações. Redireciona
    // para o dashboard em vez de renderizar uma tela que sempre falharia.
    if (requiresSession(pathname)) {
      return NextResponse.redirect(new URL(routes.dashboard, request.url))
    }

    return NextResponse.next()
  }

  const isLoggedIn = Boolean(getSessionCookie(request.cookies))

  // Página de aceite de convite: pública — o acesso é controlado pelo token
  // (validado pelo backend, com expiração e uso único)
  if (pathname.startsWith('/aceitar-convite')) {
    return NextResponse.next()
  }

  // Página de login: usuário logado é redirecionado para o app
  if (pathname === '/login') {
    // Com ?expired=1 o cookie pode existir sem sessão válida (sessão expirada
    // ou revogada em outro dispositivo). Rebater para "/" criaria um loop de
    // redirect (/ → /dashboard → 401 → /login?expired=1 → / → ...). Nesse
    // caso a página de login renderiza e o cookie stale é limpo no cliente
    // (src/app/login/login-form.tsx).
    const expired = request.nextUrl.searchParams.get('expired') === '1'
    if (isLoggedIn && !expired) {
      return NextResponse.redirect(new URL('/', request.url))
    }
    return NextResponse.next()
  }

  // Rotas protegidas: sem sessão → login (preservando o destino original)
  if (!isLoggedIn) {
    const loginUrl = new URL('/login', request.url)

    // Raiz ("/") apenas redireciona para /dashboard — não gera
    // callbackUrl=%2F; sem o parâmetro, o pós-login já cai no padrão
    if (pathname !== '/') {
      // Preserva a query string do destino (ex.: /estudantes?semestre=1) —
      // o pós-login volta para a mesma tela, com os mesmos filtros.
      const destino = pathname + request.nextUrl.search
      loginUrl.searchParams.set('callbackUrl', destino)
    }

    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Roda em todas as rotas, exceto:
     * - /api (rotas de API do Next e o proxy do Better Auth — a proteção
     *   real dessas rotas é feita pelo guard no backend, por rota)
     * - _next/static, _next/image (assets)
     * - favicon e arquivos estáticos (imagens etc.)
     */
    '/((?!api|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
