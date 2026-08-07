import { create } from 'zustand'

interface SidebarState {
  /** Whether the sidebar is collapsed to an icon rail on desktop */
  isCollapsed: boolean
  /** Set the collapsed state explicitly */
  setCollapsed: (collapsed: boolean) => void
  /** Toggle between expanded and collapsed */
  toggleCollapsed: () => void
}

/**
 * Desktop sidebar collapse state, kept in memory for the current session only
 * (no persistence). Mobile drawer behavior is unaffected (it has its own
 * isOpen state in AppLayout).
 */
export const useSidebarStore = create<SidebarState>((set) => ({
  isCollapsed: false,
  setCollapsed: (isCollapsed) => set({ isCollapsed }),
  toggleCollapsed: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
}))
