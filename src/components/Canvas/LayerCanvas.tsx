'use client'

import { useCallback, useEffect } from 'react'
import { Stage, Layer, Line, Rect } from 'react-konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useClipboard } from '@/hooks/useClipboard'
import { deleteSelection } from '@/lib/commands'
import { EntityNode, CardTextField } from './EntityNode'
import { ConnectionPath } from './ConnectionPath'
import { CardTextEditor } from './CardTextEditor'
import { CanvasGrid } from './CanvasGrid'
import { OtherLayer } from './OtherLayer'
import { getEntityVisual, getLayerBackgroundColor } from './layerVisuals'
import { useLayerData } from './hooks/useLayerData'
import { useStageViewport } from './hooks/useStageViewport'
import { useEntityDrag } from './hooks/useEntityDrag'
import { useStageInteractions } from './hooks/useStageInteractions'
import { useCardTextEditing } from './hooks/useCardTextEditing'
import { useUIStore } from '@/stores/uiStore'
import { useIsTouch } from '@/hooks/useMediaQuery'

interface LayerCanvasProps {
  width: number
  height: number
  layer: number
  onCreateConnection?: (fromEntityId: string, toEntityId: string) => void
  onNavigateToEntity?: (entityId: string) => void
}

export function LayerCanvas({ width, height, layer, onCreateConnection, onNavigateToEntity }: LayerCanvasProps) {
  const entities = useEntityStore(s => s.entities)
  const reconciliationStates = useEntityStore(s => s.reconciliationStates)
  const selectionState = useCanvasStore(s => s.selectionState)
  const connectionMode = useCanvasStore(s => s.connectionMode)
  const rectangleSelection = useCanvasStore(s => s.rectangleSelection)
  const snappingState = useCanvasStore(s => s.snappingState)
  const gridSettings = useCanvasStore(s => s.gridSettings)
  const currentTool = useCanvasStore(s => s.currentTool)
  const isPanMode = useCanvasStore(s => s.isPanMode)
  const dragState = useCanvasStore(s => s.dragState)
  const showOtherLayers = useCanvasStore(s => s.showOtherLayers)
  const setViewActions = useCanvasStore(s => s.setViewActions)
  const openInspector = useUIStore(s => s.openInspector)
  const isTouch = useIsTouch()
  const setSelectionState = useCanvasStore(s => s.setSelectionState)
  const clearSelection = useCanvasStore(s => s.clearSelection)
  const { undo, redo } = useHistoryStore()

  const layers = useLayerData(layer)
  const { stageRef, stageScale, viewport, zoomIn, zoomOut, zoomToFit, handleStageDragEnd } =
    useStageViewport(width, height)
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
        setViewport({ x: width / 2 - (x + 100) * v.zoom, y: height / 2 - (y + 60) * v.zoom })
      },
    })
    return () => setViewActions({})
  }, [zoomIn, zoomOut, zoomToFit, setViewActions, width, height])

  const createConnection = useCallback(async (from: string, to: string) => {
    try {
      await onCreateConnection?.(from, to)
    } catch (error) {
      console.error('Failed to create connection:', error)
      alert('Failed to create connection. Please try again.')
    }
  }, [onCreateConnection])

  const interactions = useStageInteractions({
    stageRef,
    currentEntities: layers.currentEntities,
    isEditing,
    onCreateConnection: createConnection,
  })

  const drag = useEntityDrag({
    currentEntities: layers.currentEntities,
    editingEntityId: editingEntity?.id,
    // Alt+drag: leave a copy at the original position, keep dragging the original
    onAltDragStart: (entityId) => { duplicate([entityId], { x: 0, y: 0 }).catch(console.error) },
  })

  // ---- editing ----
  const clearHover = interactions.handleEntityHoverLeave
  // Double-click/tap a card's title or description to edit it in place
  const editText = useCallback((entityId: string, field: CardTextField) => {
    if (connectionMode.isActive) return
    // The overlay hides the card from Konva's pointer tracking; drop its hover
    clearHover()
    startTextEdit(entityId, field)
  }, [connectionMode.isActive, startTextEdit, clearHover])

  // The details button is the one way a card opens the inspector
  const openDetails = useCallback((entityId: string) => {
    setSelectionState({ selectedEntities: new Set([entityId]), selectedConnections: new Set() })
    openInspector()
  }, [setSelectionState, openInspector])

  // Double-click/tap a connection: select it and open its details
  const openConnection = useCallback((connectionId: string) => {
    if (connectionMode.isActive) return
    setSelectionState({ selectedEntities: new Set(), selectedConnections: new Set([connectionId]) })
    openInspector()
  }, [connectionMode.isActive, setSelectionState, openInspector])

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

  const handlePaste = useCallback(() => paste({
    // centre of the visible area, offset by half an entity
    x: (-viewport.x + width / 2) / stageScale - 100,
    y: (-viewport.y + height / 2) / stageScale - 60,
  }), [paste, viewport, width, height, stageScale])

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

  // ---- render ----
  const worldLeft = -viewport.x / viewport.zoom
  const worldTop = -viewport.y / viewport.zoom

  return (
    <div className="w-full h-full bg-gray-50 overflow-hidden relative">
      <Stage
        ref={stageRef}
        width={width}
        height={height}
        x={viewport.x}
        y={viewport.y}
        scaleX={stageScale}
        scaleY={stageScale}
        draggable={isPanMode || currentTool.type === 'pan' || !rectangleSelection.isActive}
        onDragEnd={handleStageDragEnd}
        onClick={interactions.handleStageClick}
        onMouseDown={interactions.handleStageMouseDown}
        onMouseUp={interactions.handleStageMouseUp}
        onMouseMove={interactions.handleStageMouseMove}
        onMouseLeave={interactions.handleEntityHoverLeave}
        onContextMenu={interactions.handleStageContextMenu}
        style={{ cursor: isPanMode ? 'grab' : currentTool.cursor }}
      >
        <Layer>
          <CanvasGrid gridSettings={gridSettings} viewport={viewport} canvasWidth={width} canvasHeight={height} />

          {/* Layer tint */}
          <Rect
            x={worldLeft - 5000}
            y={worldTop - 5000}
            width={(width + 10000) / viewport.zoom}
            height={(height + 10000) / viewport.zoom}
            fill={getLayerBackgroundColor(layer)}
            listening={false}
          />

          {/* Every other layer, faded by distance; farther layers paint first */}
          {showOtherLayers && layers.otherLayers.map(other => (
            <OtherLayer
              key={other.layer}
              layer={other.layer}
              distance={other.distance}
              entities={other.entities}
              connections={other.connections}
              reconciliationStates={reconciliationStates}
            />
          ))}

          {/* Current layer: connections behind entities */}
          {layers.currentConnections.map(connection => (
            <ConnectionPath
              key={connection.id}
              connection={connection}
              isSelected={selectionState.selectedConnections.has(connection.id)}
              isDraggedConnection={
                !!drag.draggedEntityId &&
                (connection.fromEntityId === drag.draggedEntityId || connection.toEntityId === drag.draggedEntityId)
              }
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
              visual={getEntityVisual({
                reconciliation: reconciliationStates.get(entity.id),
                isSelected: selectionState.selectedEntities.has(entity.id),
                isConnectionSource: connectionMode.isActive && connectionMode.fromEntityId === entity.id,
                context: 'current',
              })}
              isSelected={isSelected}
              isDragging={dragState.isDragging && dragState.entityId === entity.id}
              editingField={editingField}
              draft={textEditing.draftFor(entity.id)}
              isInteractable
              isConnectionMode={connectionMode.isActive}
              isConnectionTarget={interactions.hoveredConnectionPoint?.entityId === entity.id}
              isHovered={isHovered}
              showDetailsButton={isTouch || isHovered || isSelected}
              onOpenDetails={openDetails}
              onEditText={editText}
              onConnectionPointHover={interactions.handleConnectionPointHover}
              onConnectionPointLeave={interactions.handleConnectionPointLeave}
              onMouseEnter={interactions.handleEntityHover}
              onMouseLeave={interactions.handleEntityHoverLeave}
              onClick={interactions.handleEntityClick}
              onDragStart={drag.handleDragStart}
              onDrag={drag.handleDrag}
              onDragEnd={drag.handleDragEnd}
            />
            )
          })}

          {interactions.connectionPreview && (
            <Line
              points={[
                interactions.connectionPreview.from.x,
                interactions.connectionPreview.from.y,
                interactions.connectionPreview.to.x,
                interactions.connectionPreview.to.y,
              ]}
              stroke="#2563eb"
              strokeWidth={2}
              dash={[5, 5]}
              opacity={0.7}
            />
          )}

          {rectangleSelection.isActive && rectangleSelection.startPosition && rectangleSelection.currentPosition && (
            <Rect
              x={Math.min(rectangleSelection.startPosition.x, rectangleSelection.currentPosition.x)}
              y={Math.min(rectangleSelection.startPosition.y, rectangleSelection.currentPosition.y)}
              width={Math.abs(rectangleSelection.currentPosition.x - rectangleSelection.startPosition.x)}
              height={Math.abs(rectangleSelection.currentPosition.y - rectangleSelection.startPosition.y)}
              fill="rgba(37, 99, 235, 0.1)"
              stroke="#2563eb"
              strokeWidth={1}
              dash={[5, 5]}
            />
          )}

          {snappingState.activeGuides.map(guide => (
            <Line
              key={guide.id}
              points={guide.type === 'vertical'
                ? [guide.position, worldTop, guide.position, worldTop + height / viewport.zoom]
                : [worldLeft, guide.position, worldLeft + width / viewport.zoom, guide.position]}
              stroke="#ff6b35"
              strokeWidth={1 / viewport.zoom}
              dash={[8 / viewport.zoom, 4 / viewport.zoom]}
              opacity={0.8}
            />
          ))}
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
