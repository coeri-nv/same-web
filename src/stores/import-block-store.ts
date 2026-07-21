import { create } from 'zustand'

interface ImportBlockState {
  /** Whether an import operation is currently in progress */
  isImporting: boolean
  /** Start blocking navigation (call when import starts) */
  startBlocking: () => void
  /** Stop blocking navigation (call when import finishes or errors) */
  stopBlocking: () => void
}

export const useImportBlockStore = create<ImportBlockState>((set) => ({
  isImporting: false,
  startBlocking: () => set({ isImporting: true }),
  stopBlocking: () => set({ isImporting: false }),
}))
