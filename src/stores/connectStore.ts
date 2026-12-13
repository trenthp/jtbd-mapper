import { create } from 'zustand'
import type { Point } from '@/lib/canvas/geometry'
import type { Command } from './historyStore'
import { useCanvasStore } from './canvasStore'

/**
 * A connection being made on the canvas, by either path:
 * - `handle`: dragging from a card's edge handle in Select mode;
 * - `tool`: Connect mode (C), after the source card has been tapped.
 *
 * `sourceId` and `validTargets` change only when a connection starts or ends,
 * so the canvas can read them. `pointer` and `hoverTargetId` change as the
 * pointer moves and are read only by the preview line and (as a boolean) by
 * each card, so moving doesn't re-render the canvas.
 */
export interface ConnectNotice {
  id: number
  kind: 'connected' | 'error' | 'info'
  /** For `info` / `error`; `connected` is rendered from the two titles. */
  text?: string
  /** For `connected`: titles of the two cards. */
  from?: string
  to?: string
  /** For `connected`: the history entry that Undo reverts. */
  command?: Command
}

interface ConnectState {
  sourceId: string | null
  via: 'handle' | 'tool' | null
  validTargets: ReadonlySet<string>
  /** World position of the line's free end (mouse/finger), if known. */
  pointer: Point | null
  /** Valid target under the pointer, if any. */
  hoverTargetId: string | null
  /** Brief message shown by the tool strip (confirmation with Undo, or why not). */
  notice: ConnectNotice | null

  begin: (sourceId: string, via: 'handle' | 'tool', validTargets: ReadonlySet<string>) => void
  track: (pointer: Point | null, hoverTargetId: string | null) => void
  end: () => void
  showNotice: (notice: Omit<ConnectNotice, 'id'>) => void
  clearNotice: (id?: number) => void
}

const EMPTY: ReadonlySet<string> = new Set()
let noticeId = 0

export const useConnectStore = create<ConnectState>((set) => ({
  sourceId: null,
  via: null,
  validTargets: EMPTY,
  pointer: null,
  hoverTargetId: null,
  notice: null,

  begin: (sourceId, via, validTargets) => set({ sourceId, via, validTargets, pointer: null, hoverTargetId: null }),
  track: (pointer, hoverTargetId) => set({ pointer, hoverTargetId }),
  end: () => set({ sourceId: null, via: null, validTargets: EMPTY, pointer: null, hoverTargetId: null }),
  showNotice: (notice) => set({ notice: { ...notice, id: ++noticeId } }),
  clearNotice: (id) => set(s => (id === undefined || s.notice?.id === id ? { notice: null } : s)),
}))

/** Leave Connect mode (and drop any connection in progress). */
export function exitConnectMode() {
  const canvas = useCanvasStore.getState()
  if (canvas.connectionMode.isActive) canvas.setConnectionMode({ isActive: false, fromEntityId: undefined })
  if (canvas.currentTool.cursor === 'crosshair') canvas.setCurrentTool({ type: 'select', cursor: 'default' })
  useConnectStore.getState().end()
}

/**
 * Esc while connecting: drop the connection in progress (back to "pick a
 * source" in Connect mode), or leave Connect mode if nothing was picked.
 * Returns false if there was nothing to cancel.
 */
export function cancelConnecting(): boolean {
  const connect = useConnectStore.getState()
  if (connect.sourceId) {
    connect.end()
    return true
  }
  if (useCanvasStore.getState().connectionMode.isActive) {
    exitConnectMode()
    return true
  }
  return false
}
