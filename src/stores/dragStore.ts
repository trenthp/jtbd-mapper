import { create } from 'zustand'
import type { Point } from '@/lib/canvas/geometry'

/**
 * Transient state of a card drag in progress: which cards are moving and by
 * how much. Kept out of the entity store so a drag doesn't produce a new
 * entities Map (and a re-render of everything that reads it) on every
 * pointer move. Only the dragged cards and the connections touching them
 * subscribe to it; positions are committed to the entity store once, on drop.
 */
interface DragStoreState {
  drag: { ids: ReadonlySet<string>; offset: Point } | null
  begin: (ids: ReadonlySet<string>) => void
  move: (offset: Point) => void
  end: () => void
}

export const useDragStore = create<DragStoreState>((set) => ({
  drag: null,
  begin: (ids) => set({ drag: { ids, offset: { x: 0, y: 0 } } }),
  move: (offset) => set(s => {
    if (!s.drag || (s.drag.offset.x === offset.x && s.drag.offset.y === offset.y)) return s
    return { drag: { ids: s.drag.ids, offset } }
  }),
  end: () => set({ drag: null }),
}))

/** The drag offset applying to `entityId`, or null when it isn't being dragged. */
export const selectDragOffset = (entityId: string) => (s: DragStoreState): Point | null =>
  s.drag && s.drag.ids.has(entityId) ? s.drag.offset : null
