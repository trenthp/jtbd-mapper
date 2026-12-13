'use client'

import { memo, useState } from 'react'
import { Group, Rect, Text, Circle } from 'react-konva'
import Konva from 'konva'
import { EntityWithRelations, EntityVisual } from '@/lib/types'
import { typeDef } from '@/lib/entityTypes'
import {
  cardLayout, cardFieldAt, BODY_FONT, CARD_FONT_FAMILY, DETAILS_BUTTON, TITLE_FONT,
} from '@/lib/canvas/cardLayout'
import { localAnchors } from '@/lib/canvas/connect'
import { installKonvaTextMeasure } from './textMeasure'
import { useDragStore, selectDragOffset } from '@/stores/dragStore'
import { useConnectStore } from '@/stores/connectStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { CONNECT_VISUALS, ConnectRole } from './connectVisuals'

// Measure card text with Konva from here on, so layout matches what is drawn.
installKonvaTextMeasure()

export type CardTextField = 'title' | 'description'

interface EntityNodeProps {
  entity: EntityWithRelations
  visual: Partial<EntityVisual> & {
    borderColor: string
    borderStyle: 'solid' | 'dashed' | 'dotted'
    opacity: number
    highlight: boolean
  }
  isSelected: boolean
  /** The text box being edited in place (its text is drawn by the HTML overlay instead). */
  editingField?: CardTextField | null
  /** Unsaved text to lay out and draw in place of the stored value. */
  draft?: { field: CardTextField; value: string } | null
  isInteractable?: boolean
  /** Connect mode is on (hides the details button). */
  isConnectionMode?: boolean
  /** This card's part in a connection being made, if one is. */
  connectRole?: ConnectRole | null
  isHovered?: boolean
  /** Show the top-right details button. */
  showDetailsButton?: boolean
  /** Show edge handles that start a connection when dragged. */
  showHandles?: boolean
  onOpenDetails?: (entityId: string) => void
  /** Double-click/tap on the title or description (or the empty area below the title). */
  onEditText?: (entityId: string, field: CardTextField) => void
  /** Pointer pressed on one of the edge handles. */
  onHandleDown?: (entityId: string) => void
  onMouseEnter?: (entityId: string) => void
  onMouseLeave?: () => void
  onClick: (entityId: string, e: Konva.KonvaEventObject<MouseEvent>) => void
  onDragStart: (entityId: string) => boolean
  /** Called on every drag move of this card; returns where to draw it (e.g. snapped). */
  onDrag?: (entityId: string, position: { x: number, y: number }, altKey?: boolean) => { x: number, y: number }
  onDragEnd: (entityId: string, position: { x: number, y: number }) => void
}

const CORNER_RADIUS = 8

const DASHES: Record<'solid' | 'dashed' | 'dotted', number[]> = {
  solid: [],
  dashed: [10, 5],
  dotted: [3, 3],
}

/**
 * A card on the canvas: title and description only, never truncated (the
 * card grows to fit). Type is conveyed by the card colour; the details
 * button opens the inspector; edge handles (on hover/selection in Select
 * mode) start a connection.
 *
 * Memoised: the canvas passes stable callbacks and constant visuals, so a
 * card re-renders only when its own props change. While it is part of a
 * drag it also follows the transient drag offset (see stores/dragStore), and
 * while a connection is being made it tracks whether it is the target under
 * the pointer (stores/connectStore).
 */
export const EntityNode = memo(function EntityNode({
  entity,
  visual,
  isSelected,
  editingField = null,
  draft = null,
  isInteractable = true,
  isConnectionMode = false,
  connectRole = null,
  isHovered = false,
  showDetailsButton = false,
  showHandles = false,
  onOpenDetails,
  onEditText,
  onHandleDown,
  onMouseEnter,
  onMouseLeave,
  onClick,
  onDragStart,
  onDrag,
  onDragEnd
}: EntityNodeProps) {
  const isEditing = editingField !== null
  // Non-null only while this card is being dragged (alone or with the selection)
  const dragOffset = useDragStore(selectDragOffset(entity.id))
  const isDragging = dragOffset !== null
  // Only the card under the pointer re-renders as a connection is aimed
  const isHoverTarget = useConnectStore(s => connectRole === 'target' && s.hoverTargetId === entity.id)

  const handleDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (!onDragStart(entity.id)) {
      e.target.stopDrag()
      return false
    }
  }

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (!onDrag) return
    const node = e.target
    const next = onDrag(entity.id, { x: node.x(), y: node.y() }, e.evt?.altKey ?? false)
    if (next.x !== node.x() || next.y !== node.y()) node.position(next)
  }

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    onDragEnd(entity.id, { x: e.target.x(), y: e.target.y() })
  }

  const title = draft?.field === 'title' ? draft.value : entity.title
  const description = draft?.field === 'description' ? draft.value : (entity.description ?? '')

  const def = typeDef(entity.type)
  const layout = cardLayout({ title, description }, { forceDescription: editingField === 'description' })
  const { width, height } = layout

  const handleDoubleClick = (e: Konva.KonvaEventObject<Event>) => {
    if (!onEditText) return
    const local = e.currentTarget.getRelativePointerPosition()
    onEditText(entity.id, local ? cardFieldAt(layout, local.y) : 'title')
  }

  // Border: editing > connecting > reconciliation/selection
  const connectStroke =
    connectRole === 'source' ? CONNECT_VISUALS.source
    : connectRole === 'target' ? (isHoverTarget ? CONNECT_VISUALS.hoverTarget : CONNECT_VISUALS.target)
    : null
  const stroke = isEditing ? '#3b82f6' : connectStroke?.stroke ?? visual.borderColor
  const strokeWidth = isEditing ? 3 : connectStroke?.strokeWidth ?? (isSelected ? 3 : 2)
  const dash = isEditing ? [] : connectStroke?.dash ?? DASHES[visual.borderStyle]

  return (
    <Group
      x={entity.positionX + (dragOffset?.x ?? 0)}
      y={entity.positionY + (dragOffset?.y ?? 0)}
      opacity={connectRole === 'invalid' ? CONNECT_VISUALS.invalidOpacity : 1}
      draggable={isInteractable && !isEditing}
      onDragStart={isInteractable ? handleDragStart : undefined}
      onDragMove={isInteractable ? handleDragMove : undefined}
      onDragEnd={isInteractable ? handleDragEnd : undefined}
      onClick={isInteractable ? (e) => onClick(entity.id, e) : undefined}
      onTap={isInteractable ? (e) => onClick(entity.id, e as unknown as Konva.KonvaEventObject<MouseEvent>) : undefined}
      onDblClick={isInteractable ? handleDoubleClick : undefined}
      onDblTap={isInteractable ? handleDoubleClick : undefined}
      onMouseEnter={isInteractable ? () => onMouseEnter?.(entity.id) : undefined}
      onMouseLeave={isInteractable ? () => onMouseLeave?.() : undefined}
      listening={isInteractable}
    >
      {/* Card */}
      <Rect
        width={width}
        height={height}
        fill={visual.backgroundColor || def.fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        dash={dash}
        cornerRadius={CORNER_RADIUS}
        opacity={visual.opacity}
        // Fill + stroke under a translucent (ghosted) layer would otherwise
        // be drawn through an offscreen buffer for every card, every frame
        perfectDrawEnabled={false}
        shadowForStrokeEnabled={false}
        // Shadows are costly to redraw; skip them while the card is moving
        shadowEnabled={isInteractable && !isDragging && (isSelected || visual.highlight || isEditing || isHovered)}
        shadowColor={isEditing ? 'rgba(59, 130, 246, 0.4)' : isHovered ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.3)'}
        shadowBlur={isEditing ? 12 : isSelected ? 8 : isHovered ? 6 : 4}
        shadowOffset={isHovered ? { x: 0, y: 4 } : { x: 2, y: 2 }}
      />

      {/* Title */}
      {editingField !== 'title' && (
        <Text
          x={layout.title.x}
          y={layout.title.y}
          width={layout.title.width}
          text={title}
          fontSize={TITLE_FONT.size}
          lineHeight={TITLE_FONT.lineHeight}
          fontFamily={CARD_FONT_FAMILY}
          fontStyle="bold"
          fill="#111827" // gray-900
          wrap="word"
          listening={false}
          perfectDrawEnabled={false}
        />
      )}

      {/* Description */}
      {layout.description && editingField !== 'description' && (
        <Text
          x={layout.description.x}
          y={layout.description.y}
          width={layout.description.width}
          text={description}
          fontSize={BODY_FONT.size}
          lineHeight={BODY_FONT.lineHeight}
          fontFamily={CARD_FONT_FAMILY}
          fill="#374151" // gray-700
          wrap="word"
          listening={false}
          perfectDrawEnabled={false}
        />
      )}

      {showDetailsButton && isInteractable && !isEditing && !isConnectionMode && !connectRole && (
        <DetailsButton x={width - DETAILS_BUTTON.inset - DETAILS_BUTTON.size} y={DETAILS_BUTTON.inset} onPress={() => onOpenDetails?.(entity.id)} />
      )}

      {showHandles && isInteractable && !isEditing && !isDragging && !connectRole && onHandleDown && (
        <ConnectHandles width={width} height={height} onPress={() => onHandleDown(entity.id)} />
      )}
    </Group>
  )
})

const setCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursor: string) => {
  const container = e.target.getStage()?.container()
  if (container) container.style.cursor = cursor
}

/**
 * Four edge handles. Pressing one starts a connection drag; the press is kept
 * from reaching the card and the stage so it neither moves the card nor pans.
 * Drawn at a constant screen size whatever the zoom.
 */
function ConnectHandles({ width, height, onPress }: { width: number; height: number; onPress: () => void }) {
  // Changes only when a zoom gesture ends, and only cards showing handles subscribe
  const zoom = useCanvasStore(s => s.viewport.zoom)
  const [hovered, setHovered] = useState<string | null>(null)
  const h = CONNECT_VISUALS.handle
  const k = 1 / zoom

  const stop = (e: Konva.KonvaEventObject<Event>) => { e.cancelBubble = true }
  const press = (e: Konva.KonvaEventObject<Event>) => { stop(e); onPress() }

  return (
    <>
      {localAnchors(width, height).map(a => (
        <Group
          key={a.side}
          x={a.x}
          y={a.y}
          scaleX={k}
          scaleY={k}
          onMouseDown={press}
          onTouchStart={press}
          onClick={stop}
          onTap={stop}
          onDblClick={stop}
          onDblTap={stop}
          onMouseEnter={(e) => { setHovered(a.side); setCursor(e, 'crosshair') }}
          onMouseLeave={(e) => { setHovered(null); setCursor(e, '') }}
        >
          {/* Larger invisible hit area for fingers */}
          <Circle radius={h.hitRadius} fill="transparent" />
          <Circle
            radius={h.radius}
            fill={hovered === a.side ? h.hoverFill : h.fill}
            stroke={h.stroke}
            strokeWidth={h.strokeWidth}
            listening={false}
            perfectDrawEnabled={false}
          />
        </Group>
      ))}
    </>
  )
}

/** Small "⋯" button that opens the inspector for the card. */
function DetailsButton({ x, y, onPress }: { x: number; y: number; onPress: () => void }) {
  const [hover, setHover] = useState(false)
  const size = DETAILS_BUTTON.size
  const hitPad = 6

  // Keep the press from reaching the card (selection toggle, double-click edit)
  const stop = (e: Konva.KonvaEventObject<Event>) => { e.cancelBubble = true }
  const press = (e: Konva.KonvaEventObject<Event>) => { stop(e); onPress() }

  return (
    <Group
      x={x}
      y={y}
      onClick={press}
      onTap={press}
      onDblClick={stop}
      onDblTap={stop}
      onMouseEnter={(e) => { setHover(true); setCursor(e, 'pointer') }}
      onMouseLeave={(e) => { setHover(false); setCursor(e, '') }}
    >
      {/* Larger invisible hit area for fingers */}
      <Rect x={-hitPad} y={-hitPad} width={size + hitPad * 2} height={size + hitPad * 2} fill="transparent" />
      <Rect
        width={size}
        height={size}
        cornerRadius={6}
        fill={hover ? 'rgba(255, 255, 255, 1)' : 'rgba(255, 255, 255, 0.8)'}
        stroke={hover ? 'rgba(17, 24, 39, 0.35)' : 'rgba(17, 24, 39, 0.15)'}
        strokeWidth={1}
      />
      {[-5, 0, 5].map(dx => (
        <Circle key={dx} x={size / 2 + dx} y={size / 2} radius={1.6} fill="#374151" listening={false} />
      ))}
    </Group>
  )
}
