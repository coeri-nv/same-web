import { create } from 'zustand'

interface SystemState {
  isSystemUnavailable: boolean
  setSystemUnavailable: (value: boolean) => void
}

export const useSystemStore = create<SystemState>((set) => ({
  isSystemUnavailable: false,
  setSystemUnavailable: (value: boolean) => set({ isSystemUnavailable: value }),
}))
