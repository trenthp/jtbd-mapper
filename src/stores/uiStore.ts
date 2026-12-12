import { create } from 'zustand'

/**
 * Layout chrome state for the project workspace. Panels are the same
 * components on every screen size; only how they are presented differs
 * (column vs. drawer/sheet), which is decided in the layout with CSS.
 */
interface UIState {
  /** Left outline panel (desktop column / mobile drawer) */
  outlineOpen: boolean
  /**
   * Right inspector (desktop column / mobile bottom sheet). Shown only when
   * opened explicitly — a card's details button, the Review badge, the
   * outline, double-clicking a connection — never by selection alone. While
   * open it follows the selection; closing it leaves the selection alone.
   */
  inspectorOpen: boolean
  /** Opened for the review queue (from the Review badge) rather than for an item */
  inspectorPinned: boolean

  setOutlineOpen: (open: boolean) => void
  toggleOutline: () => void
  openInspector: (opts?: { pinned?: boolean }) => void
  closeInspector: () => void
}

export const useUIStore = create<UIState>((set) => ({
  outlineOpen: true,
  inspectorOpen: false,
  inspectorPinned: false,

  setOutlineOpen: (outlineOpen) => set({ outlineOpen }),
  toggleOutline: () => set(s => ({ outlineOpen: !s.outlineOpen })),
  openInspector: (opts) => set({ inspectorOpen: true, inspectorPinned: opts?.pinned ?? false }),
  closeInspector: () => set({ inspectorOpen: false, inspectorPinned: false }),
}))
