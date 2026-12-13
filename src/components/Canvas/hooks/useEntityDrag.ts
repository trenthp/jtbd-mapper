import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { useDragStore } from '@/stores/dragStore'
import { useConnectStore } from '@/stores/connectStore'
import { moveEntities } from '@/lib/commands'
import { Point } from '@/lib/canvas/geometry'
import { DragGroup, dragGroup, dragMoves, dragOffset, snapDragPosition } from '@/lib/canvas/drag'
import { createFrameThrottle } from '@/lib/canvas/frameThrottle'
import { EntityWithRelations, SnapGuide } from '@/lib/types'

interface Options {
  currentEntities: EntityWithRelations[]
  editingEntityId?: string
  /** Called once when Alt is first held during a drag (Alt+drag duplicate). */
  onAltDragStart: (entityId: string) => void
}

const guidesKey = (guides: SnapGuide[]) => guides.map(g => `${g.type}:${g.position}`).join('|')

/**
 * Drag handling for entity nodes: group drag of the whole selection, grid and
 * alignment snapping, and a single undoable move on drop.
 *
 * Konva moves the card under the pointer itself; this hook snaps it in place
 * and publishes the group's offset to the transient drag store (at most once
 * per frame), which only the dragged cards and their connections read. The
 * entity store is written once, on drop, through `moveEntities`.
 *
 * Every callback is stable (state is read at call time), so memoised cards
 * aren't re-rendered by the drag wiring.
 */
export function useEntityDrag({ currentEntities, editingEntityId, onAltDragStart }: Options) {
  const group = useRef<DragGroup | null>(null)
  const altDuplicated = useRef(false)

  // Latest values for the stable callbacks below
  const latest = useRef({ currentEntities, editingEntityId, onAltDragStart })
  useEffect(() => {
    latest.current = { currentEntities, editingEntityId, onAltDragStart }
  })

  const publish = useMemo(() => createFrameThrottle<{ offset: Point; guides: SnapGuide[] }>(({ offset, guides }) => {
    useDragStore.getState().move(offset)
    const canvas = useCanvasStore.getState()
    if (guidesKey(canvas.snappingState.activeGuides) !== guidesKey(guides)) {
      canvas.setSnappingState({ activeGuides: guides })
    }
  }), [])
  useEffect(() => () => publish.cancel(), [publish])

  const reset = useCallback(() => {
    publish.cancel()
    group.current = null
    altDuplicated.current = false
    useDragStore.getState().end()
    const canvas = useCanvasStore.getState()
    canvas.setDragState({ isDragging: false, entityId: undefined })
    if (canvas.snappingState.activeGuides.length > 0) {
      canvas.setSnappingState({ activeGuides: [], snapPosition: undefined })
    }
  }, [publish])

  const snap = useCallback((g: DragGroup, position: Point) => {
    const lead = useEntityStore.getState().entities.get(g.leadId)
    if (!lead) return { snappedPosition: position, guides: [] as SnapGuide[] }
    const { gridSettings, snappingState } = useCanvasStore.getState()
    return snapDragPosition(g, lead, position, {
      grid: gridSettings.snapToGrid && gridSettings.isVisible ? gridSettings.gridSize : null,
      alignDistance: snappingState.isEnabled ? snappingState.snapDistance : null,
      others: latest.current.currentEntities,
    })
  }, [])

  const handleDragStart = useCallback((entityId: string): boolean => {
    const canvas = useCanvasStore.getState()
    if (latest.current.editingEntityId === entityId) return false
    if (canvas.connectionMode.isActive || useConnectStore.getState().sourceId) return false

    const selected = canvas.selectionState.selectedEntities
    const g = dragGroup(entityId, selected, useEntityStore.getState().entities)
    if (!g) return false

    // Dragging an unselected entity selects only it
    if (!selected.has(entityId)) {
      canvas.setSelectionState({ selectedEntities: new Set([entityId]), selectedConnections: new Set() })
    }

    group.current = g
    altDuplicated.current = false
    useDragStore.getState().begin(g.ids)
    canvas.setDragState({ isDragging: true, entityId, startPosition: { x: 0, y: 0 } })
    return true
  }, [])

  /** Returns where the dragged card should be drawn (snapped). */
  const handleDrag = useCallback((entityId: string, position: Point, altKey = false): Point => {
    const g = group.current
    if (!g || g.leadId !== entityId) return position

    if (altKey && !altDuplicated.current) {
      altDuplicated.current = true
      latest.current.onAltDragStart(entityId)
    }

    const { snappedPosition, guides } = snap(g, position)
    publish.push({ offset: dragOffset(g, snappedPosition), guides })
    return snappedPosition
  }, [snap, publish])

  const handleDragEnd = useCallback((entityId: string, position: Point) => {
    const g = group.current
    if (!g || g.leadId !== entityId || latest.current.editingEntityId === entityId) {
      reset()
      return
    }

    const { snappedPosition } = snap(g, position)
    const entities = useEntityStore.getState().entities
    const moves = dragMoves(g, dragOffset(g, snappedPosition)).filter(m => entities.has(m.id))
    // Writes the new positions to the store synchronously, then persists;
    // clearing the drag offset in the same tick means one render, no jump.
    moveEntities(moves).catch(error => console.error('Failed to save entity positions:', error))
    reset()
  }, [snap, reset])

  return { handleDragStart, handleDrag, handleDragEnd }
}
