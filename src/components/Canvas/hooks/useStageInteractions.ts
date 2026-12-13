import { RefObject, useCallback, useEffect, useRef, useState } from 'react'
import Konva from 'konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { entitiesIntersectingRect, stageToWorld, Point } from '@/lib/canvas/geometry'
import { EntityWithRelations } from '@/lib/types'
import type { useConnecting } from './useConnecting'

interface Options {
  stageRef: RefObject<Konva.Stage | null>
  currentEntities: EntityWithRelations[]
  isEditing: boolean
  /** Connection making (Connect mode clicks/taps are routed to it). */
  connect: ReturnType<typeof useConnecting>
}

/**
 * Pointer interactions on the stage and entities that are not drags:
 * selection (click, ctrl-click, rubber-band), Connect-mode picks (handed to
 * useConnecting), hover state, and spacebar panning.
 *
 * Handlers read store state when they run rather than subscribing to it, so
 * they keep their identity (memoised cards don't re-render) and a rubber-band
 * drag doesn't re-render the canvas on every move.
 */
export function useStageInteractions({ stageRef, currentEntities, isEditing, connect }: Options) {
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null)

  const latest = useRef({ currentEntities })
  useEffect(() => {
    latest.current = { currentEntities }
  })
  const { pickEntity, pickAt, trackPointer, consumeSuppressedClick } = connect

  const setIsPanMode = useCanvasStore(s => s.setIsPanMode)

  const pointerWorldPos = useCallback((): Point | null => {
    const stage = stageRef.current
    const pointer = stage?.getPointerPosition()
    return stage && pointer ? stageToWorld(stage, pointer) : null
  }, [stageRef])

  // ---- spacebar pan mode ----
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isEditing && !e.repeat) {
        e.preventDefault()
        setIsPanMode(true)
        document.body.style.cursor = 'grab'
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isEditing) {
        e.preventDefault()
        setIsPanMode(false)
        document.body.style.cursor = 'default'
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      document.body.style.cursor = 'default'
    }
  }, [isEditing, setIsPanMode])

  // ---- entity click / connection mode ----
  const handleEntityClick = useCallback((entityId: string, e: Konva.KonvaEventObject<MouseEvent>) => {
    const multiSelect = e.evt.ctrlKey || e.evt.metaKey
    const { connectionMode, selectionState, setSelectionState } = useCanvasStore.getState()

    if (connectionMode.isActive) {
      pickEntity(entityId)
      return
    }

    const selected = multiSelect ? new Set(selectionState.selectedEntities) : new Set<string>()
    if (selected.has(entityId)) selected.delete(entityId)
    else selected.add(entityId)
    setSelectionState({
      selectedEntities: selected,
      selectedConnections: multiSelect ? selectionState.selectedConnections : new Set(),
    })
  }, [pickEntity])

  const handleConnectionClick = useCallback((connectionId: string, e: Konva.KonvaEventObject<MouseEvent>) => {
    const multiSelect = e.evt.ctrlKey || e.evt.metaKey
    const { selectionState, setSelectionState, connectionMode } = useCanvasStore.getState()
    if (connectionMode.isActive) {
      // A line over a target card mustn't swallow the pick
      const world = pointerWorldPos()
      if (world) pickAt(world)
      return
    }
    const selected = multiSelect ? new Set(selectionState.selectedConnections) : new Set<string>()
    if (selected.has(connectionId)) selected.delete(connectionId)
    else selected.add(connectionId)
    setSelectionState({
      selectedConnections: selected,
      selectedEntities: multiSelect ? selectionState.selectedEntities : new Set(),
    })
  }, [pointerWorldPos, pickAt])

  const handleEntityHover = useCallback((entityId: string) => setHoveredEntityId(entityId), [])
  const handleEntityHoverLeave = useCallback(() => setHoveredEntityId(null), [])

  // ---- stage background ----
  const handleStageClick = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    if (e.target !== stageRef.current) return
    // The release of a handle drag isn't a click on the canvas
    if (consumeSuppressedClick()) return
    const { connectionMode, rectangleSelection, setSelectionState } = useCanvasStore.getState()
    if (connectionMode.isActive) {
      // Empty canvas or a ghosted card on another layer (those don't listen)
      const world = pointerWorldPos()
      if (world) pickAt(world)
    } else if (!rectangleSelection.isActive) {
      setSelectionState({ selectedEntities: new Set(), selectedConnections: new Set() })
    }
  }, [stageRef, consumeSuppressedClick, pointerWorldPos, pickAt])

  const handleStageMouseMove = useCallback(() => {
    const { connectionMode, rectangleSelection, setRectangleSelection } = useCanvasStore.getState()
    if (connectionMode.isActive) {
      const world = pointerWorldPos()
      if (world) trackPointer(world)
    } else if (rectangleSelection.isActive && rectangleSelection.startPosition) {
      // Only the rubber band itself (SelectionRect) re-renders
      const world = pointerWorldPos()
      if (world) setRectangleSelection({ currentPosition: world })
    }
  }, [pointerWorldPos, trackPointer])

  const handleStageMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    const { isPanMode, currentTool, connectionMode, dragState, setRectangleSelection } = useCanvasStore.getState()
    const panning = isPanMode || currentTool.type === 'pan' || e.evt.button === 1
    if (panning) {
      document.body.style.cursor = 'grabbing'
      return
    }
    const onBackground = e.target === stageRef.current
    if (onBackground && !connectionMode.isActive && !dragState.isDragging && currentTool.type === 'select') {
      const world = pointerWorldPos()
      if (world) setRectangleSelection({ isActive: true, startPosition: world, currentPosition: world })
    }
  }, [stageRef, pointerWorldPos])

  const handleStageMouseUp = useCallback(() => {
    const { isPanMode, currentTool, rectangleSelection, setSelectionState, setRectangleSelection } = useCanvasStore.getState()
    document.body.style.cursor = isPanMode || currentTool.type === 'pan' ? 'grab' : 'default'
    const { isActive, startPosition, currentPosition } = rectangleSelection
    if (isActive && startPosition && currentPosition) {
      setSelectionState({
        selectedEntities: new Set(entitiesIntersectingRect(latest.current.currentEntities, startPosition, currentPosition)),
        selectedConnections: new Set(),
      })
      setRectangleSelection({ isActive: false, startPosition: undefined, currentPosition: undefined })
    }
  }, [])

  const handleStageContextMenu = useCallback((e: Konva.KonvaEventObject<PointerEvent>) => {
    e.evt.preventDefault()
    // TODO: context menu for creating entities at pointerWorldPos()
  }, [])

  return {
    hoveredEntityId,
    handleEntityClick,
    handleConnectionClick,
    handleEntityHover,
    handleEntityHoverLeave,
    handleStageClick,
    handleStageMouseMove,
    handleStageMouseDown,
    handleStageMouseUp,
    handleStageContextMenu,
  }
}
