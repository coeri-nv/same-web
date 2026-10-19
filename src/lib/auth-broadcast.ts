/**
 * Sincronização de logout entre abas via BroadcastChannel.
 *
 * Quando o usuário faz logout em uma aba, o cookie de sessão é removido para
 * todas as abas (mesmo navegador) e a sessão é revogada no backend — mas as
 * outras abas não ficam sabendo até a próxima navegação/fetch. Este módulo
 * notifica as demais abas para que elas redirecionem para /login na hora.
 *
 * O `tabId` identifica a aba emissora: a mensagem é ignorada pela própria aba
 * (que já cuida do seu redirect no handleLogout).
 */

const AUTH_LOGOUT_CHANNEL = 'same:auth:logout'
const AUTH_PROFILE_CHANNEL = 'same:auth:profile-updated'

interface LogoutMessage {
  tabId: string
  type: 'logout'
}

interface ProfileUpdatedMessage {
  type: 'profile-updated'
}

function getTabId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // Fallback para ambientes sem crypto.randomUUID
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const tabId = typeof window === 'undefined' ? '' : getTabId()

const channels = new Map<string, BroadcastChannel>()

/** Avisa as outras abas que o usuário fez logout. */
export function broadcastLogout(): void {
  getChannel(AUTH_LOGOUT_CHANNEL)?.postMessage({ tabId, type: 'logout' } satisfies LogoutMessage)
}

/**
 * Avisa (todas as abas, inclusive a emissora) que os dados do perfil foram
 * atualizados — ex.: e-mail trocado — para que o header refaça o fetch da sessão.
 */
export function broadcastProfileUpdated(): void {
  getChannel(AUTH_PROFILE_CHANNEL)?.postMessage({
    type: 'profile-updated',
  } satisfies ProfileUpdatedMessage)
}

/** Escuta logout de outra aba. Retorna a função de cancelamento. */
export function subscribeToLogout(onLogout: () => void): () => void {
  const ch = getChannel(AUTH_LOGOUT_CHANNEL)
  if (!ch) return () => {}

  const handler = (event: MessageEvent) => {
    const message = event.data as LogoutMessage | null
    if (message?.type === 'logout' && message.tabId !== tabId) {
      onLogout()
    }
  }

  ch.addEventListener('message', handler)
  return () => ch.removeEventListener('message', handler)
}

/** Escuta atualização de perfil. Retorna a função de cancelamento. */
export function subscribeToProfileUpdated(onUpdate: () => void): () => void {
  const ch = getChannel(AUTH_PROFILE_CHANNEL)
  if (!ch) return () => {}

  const handler = (event: MessageEvent) => {
    const message = event.data as null | ProfileUpdatedMessage
    if (message?.type === 'profile-updated') {
      onUpdate()
    }
  }

  ch.addEventListener('message', handler)
  return () => ch.removeEventListener('message', handler)
}

function getChannel(name: string): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null
  let ch = channels.get(name)
  if (!ch) {
    ch = new BroadcastChannel(name)
    channels.set(name, ch)
  }
  return ch
}
