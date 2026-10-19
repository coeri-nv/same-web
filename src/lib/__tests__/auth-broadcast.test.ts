import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

interface FakeEvent {
  data: unknown
}

/**
 * jsdom não implementa BroadcastChannel — stub que entrega mensagens para
 * todas as outras instâncias do mesmo canal (como o navegador faz).
 */
class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = []

  listeners = new Set<(event: FakeEvent) => void>()

  name: string

  constructor(name: string) {
    this.name = name
    FakeBroadcastChannel.instances.push(this)
  }

  addEventListener(_type: string, listener: (event: FakeEvent) => void): void {
    this.listeners.add(listener)
  }

  close(): void {}

  postMessage(data: unknown): void {
    for (const other of FakeBroadcastChannel.instances) {
      if (other !== this) {
        for (const listener of other.listeners) listener({ data })
      }
    }
  }

  removeEventListener(_type: string, listener: (event: FakeEvent) => void): void {
    this.listeners.delete(listener)
  }
}

describe('auth-broadcast', () => {
  beforeEach(() => {
    FakeBroadcastChannel.instances = []
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('deve notificar outra aba sobre o logout', async () => {
    // Aba A: emite o broadcast
    const { broadcastLogout } = await import('../auth-broadcast')

    // Aba B: módulo recarregado (tabId diferente), escuta o broadcast
    vi.resetModules()
    const { subscribeToLogout } = await import('../auth-broadcast')

    const onLogout = vi.fn()
    const unsubscribe = subscribeToLogout(onLogout)

    broadcastLogout()

    expect(onLogout).toHaveBeenCalledTimes(1)

    unsubscribe()
  })

  it('não deve notificar a própria aba que emitiu o logout', async () => {
    const { broadcastLogout, subscribeToLogout } = await import('../auth-broadcast')

    const onLogout = vi.fn()
    const unsubscribe = subscribeToLogout(onLogout)

    broadcastLogout()

    expect(onLogout).not.toHaveBeenCalled()

    unsubscribe()
  })

  it('deve parar de escutar após o unsubscribe', async () => {
    const { broadcastLogout } = await import('../auth-broadcast')

    vi.resetModules()
    const { subscribeToLogout } = await import('../auth-broadcast')

    const onLogout = vi.fn()
    const unsubscribe = subscribeToLogout(onLogout)
    unsubscribe()

    broadcastLogout()

    expect(onLogout).not.toHaveBeenCalled()
  })

  it('deve ignorar mensagens de outro tipo no canal', async () => {
    const { subscribeToLogout } = await import('../auth-broadcast')

    vi.resetModules()
    const { broadcastLogout } = await import('../auth-broadcast')

    const onLogout = vi.fn()
    subscribeToLogout(onLogout)

    // Mensagem de outro tipo postada diretamente no canal
    const channel = new BroadcastChannel('same:auth:logout')
    channel.postMessage({ type: 'session-changed' })
    channel.close()

    expect(onLogout).not.toHaveBeenCalled()

    broadcastLogout()
  })
})
