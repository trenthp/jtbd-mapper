import { RefObject, useCallback, useEffect, useMemo, useRef } from 'react'
import Konva from 'konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useConnectStore, exitConnectMode } from '@/stores/connectStore'
import { clientToWorld, Point } from '@/lib/canvas/geometry'
import {
  cardAt, connectBlocker, inPaintOrder, validConnectTargets, CONNECT_BLOCKER_MESSAGES,
} from '@/lib/canvas/connect'
import { createFrameThrottle } from '@/lib/canvas/frameThrottle'
import { EntityWithRelations } from '@/lib/types'

interface Options {
  stageRef: RefObject<Konva.Stage | null>
  layer: number
  /** Creates the connection (through lib/commands, so it is undoable). */
  onCreateConnection?: (fromEntityId: string, toEntityId: string) => Promise<unknown> | void
}

/** Extra hit margin around cards for fingers, in world units. */
const TOUCH_PAD = 12
/** A click that lands this soon after a handle drag ends is part of that drag. */
const CLICK_SUPPRESS_MS = 400

/**
 * Making connections, by either path:
 *
 * - Select mode: press a card's edge handle and drag. A line follows the
 *   pointer; releasing over a highlighted card connects, anywhere else cancels.
 * - Connect mode (C): tap a source card, then a target. Tapping empty canvas
 *   drops the source; Esc cancels (see cancelConnecting).
 *
 * Valid targets (same or adjacent layer, not already connected) are worked
 * out once when a connection starts. Targets are found by hit-testing their
 * rectangles rather than through Konva events, so cards on the adjacent
 * layers — which are ghosted and not listening — can be targets too.
 * Pointer tracking goes to the connect store, rAF-throttled, and re-renders
 * only the preview line and the card under the pointer.
 */
export function useConnecting({ stageRef, layer, onCreateConnection }: Options) {
  // Valid targets in paint order (current layer last, i.e. on top)
  const targets = useRef<EntityWithRelations[]>([])
  const suppressClickUntil = useRef(0)
  const detachHandleDrag = useRef<(() => void) | null>(null)

  const latest = useRef({ layer, onCreateConnection })
  useEffect(() => {
    latest.current = { layer, onCreateConnection }
  })

  const begin = useCallback((sourceId: string, via: 'handle' | 'tool') => {
    const { entities, connections } = useEntityStore.getState()
    const valid = validConnectTargets(sourceId, entities.values(), connections.values())
    targets.current = inPaintOrder(
      Array.from(valid, id => entities.get(id)).filter((e): e is EntityWithRelations => !!e),
      latest.current.layer,
    )
    useConnectStore.getState().begin(sourceId, via, valid)
  }, [])

  const create = useCallback(async (fromId: string, toId: string) => {
    const { entities } = useEntityStore.getState()
    const connect = useConnectStore.getState()
    try {
      await latest.current.onCreateConnection?.(fromId, toId)
      const past = useHistoryStore.getState().past
      connect.showNotice({
        kind: 'connected',
        from: entities.get(fromId)?.title ?? 'card',
        to: entities.get(toId)?.title ?? 'card',
        command: past[past.length - 1],
      })
    } catch (error) {
      console.error('Failed to create connection:', error)
      connect.showNotice({
        kind: 'error',
        text: `Couldn’t connect: ${error instanceof Error ? error.message : 'please try again'}`,
      })
    }
  }, [])

  /** Explain why a card that isn't a valid target can't be connected. */
  const explain = useCallback((sourceId: string, targetId: string) => {
    const { entities, connections } = useEntityStore.getState()
    const source = entities.get(sourceId)
    const target = entities.get(targetId)
    if (!source || !target) return
    const blocker = connectBlocker(source, target, connections.values())
    if (blocker) useConnectStore.getState().showNotice({ kind: 'info', text: CONNECT_BLOCKER_MESSAGES[blocker] })
  }, [])

  const hoverTargetAt = useCallback((world: Point, pad: number) => cardAt(world, targets.current, pad)?.id ?? null, [])

  // ---- handle drag (Select mode) ----

  const startHandleDrag = useCallback((sourceId: string) => {
    const stage = stageRef.current
    if (!stage || useConnectStore.getState().sourceId) return
    begin(sourceId, 'handle')

    const toWorld = (e: PointerEvent) => {
      const rect = stage.container().getBoundingClientRect()
      return clientToWorld(
        { x: e.clientX, y: e.clientY },
        { x: rect.left, y: rect.top },
        { x: stage.x(), y: stage.y(), scale: stage.scaleX() },
      )
    }
    const padFor = (e: PointerEvent) => (e.pointerType === 'touch' ? TOUCH_PAD : 0)
    const stillOurs = () => {
      const s = useConnectStore.getState()
      return s.via === 'handle' && s.sourceId === sourceId
    }

    const track = createFrameThrottle<{ world: Point; pad: number }>(({ world, pad }) => {
      if (stillOurs()) useConnectStore.getState().track(world, hoverTargetAt(world, pad))
    })

    const onMove = (e: PointerEvent) => {
      if (!e.isPrimary) return
      if (!stillOurs()) { detach(); return } // cancelled (Esc, tool change)
      track.push({ world: toWorld(e), pad: padFor(e) })
    }
    const onUp = (e: PointerEvent) => {
      if (!e.isPrimary) return
      detach()
      if (!stillOurs()) return
      const targetId = hoverTargetAt(toWorld(e), padFor(e))
      useConnectStore.getState().end()
      suppressClickUntil.current = performance.now() + CLICK_SUPPRESS_MS
      if (targetId) create(sourceId, targetId)
    }
    const onCancel = () => {
      detach()
      if (stillOurs()) useConnectStore.getState().end()
    }
    const detach = () => {
      track.cancel()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('blur', onCancel)
      if (detachHandleDrag.current === detach) detachHandleDrag.current = null
    }

    detachHandleDrag.current?.()
    detachHandleDrag.current = detach
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('blur', onCancel)
  }, [stageRef, begin, create, hoverTargetAt])

  // ---- Connect mode (tap a source, then a target) ----

  /** A current-layer card was clicked/tapped in Connect mode. */
  const pickEntity = useCallback((entityId: string) => {
    const s = useConnectStore.getState()
    if (!s.sourceId) {
      begin(entityId, 'tool')
    } else if (entityId === s.sourceId) {
      s.end() // tapping the source again un-picks it
    } else if (s.validTargets.has(entityId)) {
      const sourceId = s.sourceId
      exitConnectMode()
      create(sourceId, entityId)
    } else {
      explain(s.sourceId, entityId)
    }
  }, [begin, create, explain])

  /**
   * A click/tap in Connect mode that didn't land on a current-layer card:
   * empty canvas, a connection line, or a ghosted card on another layer.
   */
  const pickAt = useCallback((world: Point) => {
    const s = useConnectStore.getState()
    if (!s.sourceId) return
    // Taps on the stage arrive as emulated mouse clicks, so ask the device
    const pad = window.matchMedia('(pointer: coarse)').matches ? TOUCH_PAD : 0
    const targetId = hoverTargetAt(world, pad)
    if (targetId) {
      const sourceId = s.sourceId
      exitConnectMode()
      create(sourceId, targetId)
      return
    }
    // A card that can't be a target: say why, keep the source
    const { entities } = useEntityStore.getState()
    const card = cardAt(world, inPaintOrder(Array.from(entities.values()), latest.current.layer), pad)
    if (card) explain(s.sourceId, card.id)
    else s.end()
  }, [create, explain, hoverTargetAt])

  const toolTrack = useMemo(() => createFrameThrottle<Point>(world => {
    const s = useConnectStore.getState()
    if (s.via === 'tool') s.track(world, hoverTargetAt(world, 0))
  }), [hoverTargetAt])

  /** Mouse moved over the stage in Connect mode (touch has no hover). */
  const trackPointer = useCallback((world: Point) => {
    if (useConnectStore.getState().via === 'tool') toolTrack.push(world)
  }, [toolTrack])

  /** True if a click now is the tail end of a handle drag and should be ignored. */
  const consumeSuppressedClick = useCallback(() => {
    if (performance.now() >= suppressClickUntil.current) return false
    suppressClickUntil.current = 0
    return true
  }, [])

  // Anything that changes the mode or the layer drops a connection in progress
  useEffect(() => useCanvasStore.subscribe((state, prev) => {
    if (
      state.connectionMode.isActive !== prev.connectionMode.isActive ||
      state.currentLayer !== prev.currentLayer ||
      state.currentTool.type !== prev.currentTool.type
    ) {
      if (useConnectStore.getState().sourceId) useConnectStore.getState().end()
    }
  }), [])

  useEffect(() => () => {
    detachHandleDrag.current?.()
    toolTrack.cancel()
    useConnectStore.getState().end()
  }, [toolTrack])

  return { startHandleDrag, pickEntity, pickAt, trackPointer, consumeSuppressedClick }
}
