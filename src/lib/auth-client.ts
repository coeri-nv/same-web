import { createAuthClient } from 'better-auth/react'

/**
 * Cliente do Better Auth (navegador).
 *
 * Sem baseURL = mesma origem: as chamadas batem no proxy Next.js
 * (src/app/api/auth/[...all]/route.ts), que repassa ao backend e devolve
 * o cookie de sessão para o domínio do frontend.
 *
 * Uso:
 *   authClient.signIn.email({ email, password })
 *   authClient.signOut()
 *   authClient.useSession()   // hook React (estado reativo)
 */
export const authClient = createAuthClient()
