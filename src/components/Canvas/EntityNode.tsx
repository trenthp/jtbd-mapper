'use client'

import { memo, useState } from 'react'
import { Group, Rect, Text, Circle } from 'react-konva'
import Konva from 'konva'
import { EntityWithRelations, EntityVisual } from '@/lib/types'
import { typeDef } from '@/lib/entityTypes'
import {
  cardLayout, cardFieldAt, BODY_FONT, CARD_FONT_FAMILY, DETAILS_BUTTON, TITLE_FONT,
} from '@/lib/canvas/cardLayout'
import { installKonvaTextMeasure } from './textMeasure'
import { useDragStore, selectDragOffset } from '@/stores/dragStore'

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
  isConnectionMode?: boolean
  isConnectionTarget?: boolean
  isHovered?: boolean
  /** Show the top-right details button. */
  showDetailsButton?: boolean
  onOpenDetails?: (entityId: string) => void
  /** Double-click/tap on the title or description (or the empty area below the title). */
  onEditText?: (entityId: string, field: CardTextField) => void
  onConnectionPointHover?: (entityId: string, point: string) => void
  onConnectionPointLeave?: (entityId: string) => void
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
 * card grows to fit). Type is conveyed by the card colour; connection handles
 * appear only in Connect mode; the details button opens the inspector.
 *
 * Memoised: the canvas passes stable callbacks and constant visuals, so a
 * card re-renders only when its own props change. While it is part of a
 * drag it also follows the transient drag offset (see stores/dragStore).
 */
export const EntityNode = memo(function EntityNode({
  entity,
  visual,
  isSelected,
  editingField = null,
  draft = null,
  isInteractable = true,
  isConnectionMode = false,
  isConnectionTarget = false,
  isHovered = false,
  showDetailsButton = false,
  onOpenDetails,
  onEditText,
  onConnectionPointHover,
  onConnectionPointLeave,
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

  const anchors: Array<{ point: string; x: number; y: number }> = [
    { point: 'left', x: 0, y: height / 2 },
    { point: 'right', x: width, y: height / 2 },
    { point: 'top', x: width / 2, y: 0 },
    { point: 'bottom', x: width / 2, y: height },
  ]

  return (
    <Group
      x={entity.positionX + (dragOffset?.x ?? 0)}
      y={entity.positionY + (dragOffset?.y ?? 0)}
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
        stroke={isEditing ? '#3b82f6' : visual.borderColor}
        strokeWidth={isEditing || isSelected ? 3 : 2}
        dash={isEditing ? [] : DASHES[visual.borderStyle]}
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

      {showDetailsButton && isInteractable && !isEditing && !isConnectionMode && (
        <DetailsButton x={width - DETAILS_BUTTON.inset - DETAILS_BUTTON.size} y={DETAILS_BUTTON.inset} onPress={() => onOpenDetails?.(entity.id)} />
      )}

      {/* Connection handles: only while connecting */}
      {isConnectionMode && anchors.map(a => (
        <Circle
          key={a.point}
          x={a.x}
          y={a.y}
          radius={8}
          fill={isConnectionTarget ? '#10b981' : visual.borderColor}
          stroke="#ffffff"
          strokeWidth={2}
          onMouseEnter={() => onConnectionPointHover?.(entity.id, a.point)}
          onMouseLeave={() => onConnectionPointLeave?.(entity.id)}
        />
      ))}
    </Group>
  )
})

/** Small "⋯" button that opens the inspector for the card. */
function DetailsButton({ x, y, onPress }: { x: number; y: number; onPress: () => void }) {
  const [hover, setHover] = useState(false)
  const size = DETAILS_BUTTON.size
  const hitPad = 6

  // Keep the press from reaching the card (selection toggle, double-click edit)
  const stop = (e: Konva.KonvaEventObject<Event>) => { e.cancelBubble = true }
  const press = (e: Konva.KonvaEventObject<Event>) => { stop(e); onPress() }
  const setCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursor: string) => {
    const container = e.target.getStage()?.container()
    if (container) container.style.cursor = cursor
  }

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
