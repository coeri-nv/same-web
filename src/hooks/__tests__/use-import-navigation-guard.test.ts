import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useImportBlockStore } from '@/stores/import-block-store'

import { useImportNavigationGuard } from '../use-import-navigation-guard'

/**
 * Captures the listeners the hook registers, so tests can invoke them directly
 * without depending on jsdom's history traversal quirks.
 */
function captureListener(type: 'beforeunload' | 'popstate') {
  let handler: ((e?: Event) => void) | undefined

  vi.spyOn(window, 'addEventListener').mockImplementation(((t: string, cb: EventListener) => {
    if (t === type) handler = cb as (e?: Event) => void
  }) as typeof window.addEventListener)

  return () => handler
}

function getHistoryState(): null | { __importGuard?: boolean } {
  return window.history.state as null | { __importGuard?: boolean }
}

describe('useImportNavigationGuard', () => {
  beforeEach(() => {
    useImportBlockStore.setState({ isImporting: false })
    vi.restoreAllMocks()
    // Normalize the current history entry so leftover sentinels from previous
    // tests can't leak into the next one.
    window.history.replaceState(null, '', window.location.href)
  })

  it('should not register protections or push a sentinel entry while idle', () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    const urlAtStart = window.location.href

    renderHook(() => useImportNavigationGuard())

    expect(addListener).not.toHaveBeenCalledWith('beforeunload', expect.any(Function))
    expect(addListener).not.toHaveBeenCalledWith('popstate', expect.any(Function))
    expect(getHistoryState()).toBeNull()
    expect(window.location.href).toBe(urlAtStart)
  })

  it('should register protections and push a sentinel entry while importing', () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    const urlAtStart = window.location.href

    renderHook(() => useImportNavigationGuard())

    act(() => {
      useImportBlockStore.getState().startBlocking()
    })

    expect(addListener).toHaveBeenCalledWith('beforeunload', expect.any(Function))
    expect(addListener).toHaveBeenCalledWith('popstate', expect.any(Function))
    expect(getHistoryState()?.__importGuard).toBe(true)
    expect(window.location.href).toBe(urlAtStart)
  })

  it('should prevent unload while an import is in progress', () => {
    const getBeforeUnloadHandler = captureListener('beforeunload')

    renderHook(() => useImportNavigationGuard())

    act(() => {
      useImportBlockStore.getState().startBlocking()
    })

    const event = new Event('beforeunload', { cancelable: true })
    const preventDefault = vi.spyOn(event, 'preventDefault')

    act(() => {
      getBeforeUnloadHandler()?.(event)
    })

    expect(preventDefault).toHaveBeenCalled()
  })

  it('should step forward onto the sentinel when a back navigation happens', () => {
    const getPopStateHandler = captureListener('popstate')

    renderHook(() => useImportNavigationGuard())

    act(() => {
      useImportBlockStore.getState().startBlocking()
    })

    // The browser back button moves the pointer off the sentinel: simulate the
    // resulting entry (no sentinel marker) before popstate fires.
    act(() => {
      window.history.replaceState(null, '', window.location.href)
    })

    const forwardSpy = vi.spyOn(window.history, 'forward')

    // Simulate the popstate event the browser dispatches on back navigation
    act(() => {
      getPopStateHandler()?.()
    })

    expect(forwardSpy).toHaveBeenCalled()
  })

  it('should not step forward again when already on a sentinel entry', () => {
    const getPopStateHandler = captureListener('popstate')

    renderHook(() => useImportNavigationGuard())

    act(() => {
      useImportBlockStore.getState().startBlocking()
    })

    // Top of the stack is the sentinel right now
    expect(getHistoryState()?.__importGuard).toBe(true)

    const forwardSpy = vi.spyOn(window.history, 'forward')

    // popstate fired by the trap's own forward() — must not loop
    act(() => {
      getPopStateHandler()?.()
    })

    expect(forwardSpy).not.toHaveBeenCalled()
  })

  it('should remove the listeners and step off the sentinel when the import finishes', () => {
    const removeListener = vi.spyOn(window, 'removeEventListener')
    const backSpy = vi.spyOn(window.history, 'back')

    renderHook(() => useImportNavigationGuard())

    act(() => {
      useImportBlockStore.getState().startBlocking()
    })

    expect(getHistoryState()?.__importGuard).toBe(true)

    act(() => {
      useImportBlockStore.getState().stopBlocking()
    })

    expect(removeListener).toHaveBeenCalledWith('beforeunload', expect.any(Function))
    expect(removeListener).toHaveBeenCalledWith('popstate', expect.any(Function))
    // Cleanup steps back off the sentinel entry, restoring the history stack
    expect(backSpy).toHaveBeenCalled()
  })

  it('should not touch the history when unmounting while idle', () => {
    const backSpy = vi.spyOn(window.history, 'back')

    const { unmount } = renderHook(() => useImportNavigationGuard())

    act(() => {
      unmount()
    })

    expect(backSpy).not.toHaveBeenCalled()
  })
})
