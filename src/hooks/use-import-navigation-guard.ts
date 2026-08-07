'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'

import { useImportBlockStore } from '@/stores/import-block-store'

/** State marker used on the sentinel history entry pushed during imports */
const IMPORT_GUARD_STATE = { __importGuard: true }

/**
 * Protects the page while an import is in progress:
 *
 * - Registers the native browser `beforeunload` protection, preventing the
 *   user from accidentally reloading, closing the tab or leaving the page.
 * - Traps the browser back/forward buttons by pushing a single sentinel
 *   history entry (same URL) and stepping forward onto it on every
 *   `popstate`, so client-side navigations (which don't fire `beforeunload`)
 *   can't leave the page mid-import — without polluting the history stack.
 *
 * Must be mounted in a component that stays mounted for the whole app session
 * (AppLayout) since it reacts to the global import block store.
 */
export function useImportNavigationGuard() {
  const isImporting = useImportBlockStore((state) => state.isImporting)

  useEffect(() => {
    const protectedUrl = window.location.href

    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault()
      // Chrome still requires returnValue to be set (deprecated but necessary)
      e.returnValue = ''
    }

    // The sentinel is the only entry above the current position, so stepping
    // forward always lands back on it (same URL — no visual change).
    function handlePopState() {
      // Already on a sentinel entry (this popstate came from our own
      // forward()): the trap is in place, nothing to do.
      if (window.history.state?.__importGuard) {
        return
      }

      // Real attempt to leave the import page — step forward onto the
      // sentinel and notify the user.
      window.history.forward()
      toast.warning('Importação em andamento', {
        description: 'A navegação está bloqueada até a conclusão da importação.',
        duration: 3_000,
      })
    }

    if (isImporting) {
      window.addEventListener('beforeunload', handleBeforeUnload)
      window.addEventListener('popstate', handlePopState)

      // Push the sentinel entry on top of the history stack (same URL), so the
      // back button pops it instead of leaving the page.
      window.history.pushState(IMPORT_GUARD_STATE, '', protectedUrl)
    }

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('popstate', handlePopState)

      // Step back off the sentinel entry so the history stack is restored
      // after the import finishes (the URL is unchanged, so this is a no-op
      // visually).
      if (window.history.state?.__importGuard) {
        window.history.back()
      }
    }
  }, [isImporting])
}
