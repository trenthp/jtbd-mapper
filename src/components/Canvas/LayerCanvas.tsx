'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { Stage, Layer } from 'react-konva'
import Konva from 'konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore, selectUntracedIds } from '@/stores/entityStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useConnectStore } from '@/stores/connectStore'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useClipboard } from '@/hooks/useClipboard'
import { deleteSelection } from '@/lib/commands'
import { EntityNode, CardTextField } from './EntityNode'
import { ConnectionPath } from './ConnectionPath'
import { CardTextEditor } from './CardTextEditor'
import { CanvasGrid } from './CanvasGrid'
import { SnapGuides, SelectionRect } from './CanvasOverlays'
import { ConnectPreview, RaisedTargets } from './ConnectOverlay'
import { ConnectRole } from './connectVisuals'
import { OtherLayer } from './OtherLayer'
import { isFlaggedForReview } from './layerVisuals'
import { useCardFontsVersion } from './textMeasure'
import { PAPER } from './palette'
import { ENTITY_WIDTH, ENTITY_HEIGHT } from '@/lib/canvas/geometry'
import { useLayerData } from './hooks/useLayerData'
import { useStageViewport } from './hooks/useStageViewport'
import { useEntityDrag } from './hooks/useEntityDrag'
import { useStageInteractions } from './hooks/useStageInteractions'
import { useCardTextEditing } from './hooks/useCardTextEditing'
import { useConnecting } from './hooks/useConnecting'
import { useUIStore } from '@/stores/uiStore'
import { useIsTouch } from '@/hooks/useMediaQuery'

// Phones report devicePixelRatio 3; at that density every canvas layer has
// 9x the pixels to fill per frame. 2x is visually indistinguishable on cards
// and halves the fill cost. Must be set before the stage is created.
if (typeof window !== 'undefined') {
  Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
}

interface LayerCanvasProps {
  width: number
  height: number
  layer: number
  /** Create a connection (undoably); rejects on failure. */
  onCreateConnection?: (fromEntityId: string, toEntityId: string) => Promise<unknown> | void
  onNavigateToEntity?: (entityId: string) => void
}

export function LayerCanvas({ width, height, layer, onCreateConnection, onNavigateToEntity }: LayerCanvasProps) {
  const entities = useEntityStore(s => s.entities)
  const reconciliationStates = useEntityStore(s => s.reconciliationStates)
  // Memoised on ids, layers and connections only: moving or editing a card keeps the same Set
  const untracedIds = useEntityStore(selectUntracedIds)
  // Bumps once if the card fonts finish loading after first layout
  const fontsVersion = useCardFontsVersion()
  // Subscriptions here re-render the whole canvas, so nothing that changes
  // per frame (viewport, drag offsets, guides, rubber band) is read here.
  const selectionState = useCanvasStore(s => s.selectionState)
  const connectionMode = useCanvasStore(s => s.connectionMode)
  const isRectangleSelecting = useCanvasStore(s => s.rectangleSelection.isActive)
  const gridSettings = useCanvasStore(s => s.gridSettings)
  const currentTool = useCanvasStore(s => s.currentTool)
  const isPanMode = useCanvasStore(s => s.isPanMode)
  const showOtherLayers = useCanvasStore(s => s.showOtherLayers)
  // Change only when a connection starts or ends
  const connectSourceId = useConnectStore(s => s.sourceId)
  const connectTargets = useConnectStore(s => s.validTargets)
  const setViewActions = useCanvasStore(s => s.setViewActions)
  const openInspector = useUIStore(s => s.openInspector)
  const isTouch = useIsTouch()
  const setSelectionState = useCanvasStore(s => s.setSelectionState)
  const clearSelection = useCanvasStore(s => s.clearSelection)
  const undo = useHistoryStore(s => s.undo)
  const redo = useHistoryStore(s => s.redo)

  const layers = useLayerData(layer)
  const { stageRef, zoomIn, zoomOut, zoomToFit, handleStageDragEnd } = useStageViewport(width, height)
  const { copy, paste, duplicate } = useClipboard()
  const textEditing = useCardTextEditing()
  const startTextEdit = textEditing.start
  const editingEntity = textEditing.edit ? entities.get(textEditing.edit.entityId) : undefined
  const isEditing = editingEntity !== undefined

  // A just-created card opens straight into title editing. Deferred out of
  // the effect because start() renders synchronously (flushSync).
  const pendingTitleEdit = useCanvasStore(s => s.pendingTitleEdit)
  useEffect(() => {
    if (!pendingTitleEdit || !entities.has(pendingTitleEdit)) return
    const entityId = pendingTitleEdit
    // Clearing the request re-runs this effect, so the timer must not be
    // cancelled by cleanup; start() ignores an entity that has since gone.
    useCanvasStore.getState().requestTitleEdit(null)
    setTimeout(() => startTextEdit(entityId, 'title'), 0)
  }, [pendingTitleEdit, entities, startTextEdit])

  // Expose zoom controls to chrome outside the canvas (header, tool strip)
  useEffect(() => {
    setViewActions({
      zoomIn,
      zoomOut,
      zoomToFit: () => zoomToFit(Array.from(useEntityStore.getState().entities.values())),
      // Centre an entity (given its top-left) in the visible area at the current zoom
      panTo: (x, y) => {
        const { viewport: v, setViewport } = useCanvasStore.getState()
        setViewport({ x: width / 2 - (x + ENTITY_WIDTH / 2) * v.zoom, y: height / 2 - (y + ENTITY_HEIGHT / 2) * v.zoom })
      },
    })
    return () => setViewActions({})
  }, [zoomIn, zoomOut, zoomToFit, setViewActions, width, height])

  const connect = useConnecting({ stageRef, layer, onCreateConnection })

  const interactions = useStageInteractions({
    stageRef,
    currentEntities: layers.currentEntities,
    isEditing,
    connect,
  })

  // Alt+drag: leave a copy at the original position, keep dragging the original
  const altDuplicate = useCallback((entityId: string) => {
    duplicate([entityId], { x: 0, y: 0 }).catch(console.error)
  }, [duplicate])

  const drag = useEntityDrag({
    currentEntities: layers.currentEntities,
    editingEntityId: editingEntity?.id,
    onAltDragStart: altDuplicate,
  })

  // ---- editing ----
  const clearHover = interactions.handleEntityHoverLeave
  // Double-click/tap a card's title or description to edit it in place
  const editText = useCallback((entityId: string, field: CardTextField) => {
    if (useCanvasStore.getState().connectionMode.isActive) return
    // The overlay hides the card from Konva's pointer tracking; drop its hover
    clearHover()
    startTextEdit(entityId, field)
  }, [startTextEdit, clearHover])

  // The details button is the one way a card opens the inspector
  const openDetails = useCallback((entityId: string) => {
    setSelectionState({ selectedEntities: new Set([entityId]), selectedConnections: new Set() })
    openInspector()
  }, [setSelectionState, openInspector])

  // Double-click/tap a connection: select it and open its details
  const openConnection = useCallback((connectionId: string) => {
    if (useCanvasStore.getState().connectionMode.isActive) return
    setSelectionState({ selectedEntities: new Set(), selectedConnections: new Set([connectionId]) })
    openInspector()
  }, [setSelectionState, openInspector])

  // ---- keyboard shortcuts ----
  const handleDelete = useCallback(async () => {
    const entityIds = Array.from(selectionState.selectedEntities)
    const connectionIds = Array.from(selectionState.selectedConnections)
    if (entityIds.length === 0 && connectionIds.length === 0) return
    try {
      await deleteSelection(entityIds, connectionIds)
    } catch (error) {
      console.error('Failed to delete selection:', error)
    }
    clearSelection()
  }, [selectionState, clearSelection])

  const handlePaste = useCallback(() => {
    const stage = stageRef.current
    if (!stage) return
    // centre of the visible area, offset by half an entity
    paste({
      x: (-stage.x() + width / 2) / stage.scaleX() - ENTITY_WIDTH / 2,
      y: (-stage.y() + height / 2) / stage.scaleY() - ENTITY_HEIGHT / 2,
    })
  }, [paste, stageRef, width, height])

  const handleSelectAll = useCallback(() => setSelectionState({
    selectedEntities: new Set(layers.currentEntities.map(e => e.id)),
    selectedConnections: new Set(layers.currentConnections.map(c => c.id)),
  }), [layers.currentEntities, layers.currentConnections, setSelectionState])

  useKeyboardShortcuts({
    onDelete: handleDelete,
    onCopy: copy,
    onPaste: handlePaste,
    onDuplicate: () => duplicate(),
    onSelectAll: handleSelectAll,
    onUndo: undo,
    onRedo: redo,
    onZoomIn: zoomIn,
    onZoomOut: zoomOut,
    onZoomToFit: () => zoomToFit(Array.from(entities.values())),
    isEnabled: !isEditing,
  })

  // ---- connecting ----
  const connectRole = (entityId: string): ConnectRole | null => {
    if (!connectSourceId) return null
    if (entityId === connectSourceId) return 'source'
    return connectTargets.has(entityId) ? 'target' : 'invalid'
  }
  // Valid targets on the neighbouring layers, raised above the ghosted layers
  const raisedTargets = useMemo(() => {
    if (!connectSourceId) return []
    return Array.from(connectTargets, id => entities.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e && e.layer !== layer)
  }, [connectSourceId, connectTargets, entities, layer])
  // Handles start a drag-to-connect from Select mode
  const handlesEnabled = currentTool.type === 'select' && !connectionMode.isActive && !isPanMode &&
    !connectSourceId && !isRectangleSelecting && !isEditing

  // ---- render ----
  return (
    <div
      className="w-full h-full overflow-hidden relative"
      // Paper ground as CSS: free, and independent of pan/zoom. touch-action
      // none hands every gesture on the canvas straight to our handlers
      // (no browser pan/zoom arbitration delay on touch).
      style={{ backgroundColor: PAPER, touchAction: 'none' }}
    >
      <Stage
        ref={stageRef}
        width={width}
        height={height}
        draggable={isPanMode || currentTool.type === 'pan' || !isRectangleSelecting}
        onDragEnd={handleStageDragEnd}
        onClick={interactions.handleStageClick}
        onMouseDown={interactions.handleStageMouseDown}
        onMouseUp={interactions.handleStageMouseUp}
        onMouseMove={interactions.handleStageMouseMove}
        onMouseLeave={interactions.handleEntityHoverLeave}
        onContextMenu={interactions.handleStageContextMenu}
        style={{ cursor: isPanMode ? 'grab' : currentTool.cursor }}
      >
        {/* Static backdrop on its own canvas: grid and the ghosted other
            layers. Never hit-tested, and not redrawn while a card is dragged.
            Both layers remount if the card fonts load late, so every card
            re-measures its text. */}
        <Layer listening={false} key={`backdrop-${fontsVersion}`}>
          <CanvasGrid gridSettings={gridSettings} />

          {/* Every other layer, faded by distance; farther layers paint first */}
          {showOtherLayers && layers.otherLayers.map(other => (
            <OtherLayer
              key={other.layer}
              layer={other.layer}
              distance={other.distance}
              entities={other.entities}
              connections={other.connections}
              reconciliationStates={reconciliationStates}
              untracedIds={untracedIds}
            />
          ))}
        </Layer>

        <Layer key={`current-${fontsVersion}`}>
          {raisedTargets.length > 0 && (
            <RaisedTargets entities={raisedTargets} reconciliationStates={reconciliationStates} untracedIds={untracedIds} />
          )}

          {/* Current layer: connections behind entities */}
          {layers.currentConnections.map(connection => (
            <ConnectionPath
              key={connection.id}
              connection={connection}
              isSelected={selectionState.selectedConnections.has(connection.id)}
              onNavigateToEntity={onNavigateToEntity}
              currentLayer={layer}
              onClick={interactions.handleConnectionClick}
              onDoubleClick={openConnection}
            />
          ))}

          {layers.currentEntities.map(entity => {
            const isSelected = selectionState.selectedEntities.has(entity.id)
            const isHovered = interactions.hoveredEntityId === entity.id
            const editingField = editingEntity?.id === entity.id ? textEditing.edit!.field : null
            return (
            <EntityNode
              key={entity.id}
              entity={entity}
              isFlagged={isFlaggedForReview(reconciliationStates.get(entity.id))}
              isUntraced={untracedIds.has(entity.id)}
              isSelected={isSelected}
              editingField={editingField}
              draft={textEditing.draftFor(entity.id)}
              isInteractable
              isConnectionMode={connectionMode.isActive}
              connectRole={connectRole(entity.id)}
              isHovered={isHovered}
              showDetailsButton={isTouch || isHovered || isSelected}
              // On touch there's no hover: handles show on the selected card
              showHandles={handlesEnabled && (isTouch ? isSelected : isHovered || isSelected)}
              onOpenDetails={openDetails}
              onEditText={editText}
              onHandleDown={connect.startHandleDrag}
              onMouseEnter={interactions.handleEntityHover}
              onMouseLeave={interactions.handleEntityHoverLeave}
              onClick={interactions.handleEntityClick}
              onDragStart={drag.handleDragStart}
              onDrag={drag.handleDrag}
              onDragEnd={drag.handleDragEnd}
            />
            )
          })}

          {connectSourceId && <ConnectPreview />}

          <SelectionRect />
          <SnapGuides />
        </Layer>
      </Stage>

      {editingEntity && textEditing.edit && (
        <CardTextEditor
          key={`${editingEntity.id}:${textEditing.edit.field}`}
          stageRef={stageRef}
          entity={editingEntity}
          field={textEditing.edit.field}
          value={textEditing.edit.value}
          onChange={textEditing.change}
          onCommit={textEditing.commit}
          onCancel={textEditing.cancel}
        />
      )}
    </div>
  )
}
