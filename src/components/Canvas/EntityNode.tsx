'use client'

import { memo, useState } from 'react'
import { Group, Rect, Text } from 'react-konva'
import Konva from 'konva'
import { EntityWithRelations } from '@/lib/types'
import { typeDef } from '@/lib/entityTypes'
import {
  cardLayout, cardFieldAt, cardFontFamily, cardTypeLabel, labelRowLayout,
  BAND_HEIGHT, BAND_RULE, BODY_FONT, DETAILS_BUTTON, LABEL_FONT, LABEL_ROW, TAG, TAG_FONT, TITLE_FONT,
} from '@/lib/canvas/cardLayout'
import { localAnchors } from '@/lib/canvas/connect'
import { installKonvaTextMeasure } from './textMeasure'
import { useDragStore, selectDragOffset } from '@/stores/dragStore'
import { useConnectStore } from '@/stores/connectStore'
import { useCanvasStore } from '@/stores/canvasStore'
import { CONNECT_VISUALS, ConnectRole, LineStyle, OutlineStyle } from './connectVisuals'
import { MonoText } from './MonoText'
import { FLAG_HEX, INK, INK_SOFT, WHITE, layerColor } from './palette'

// Measure card text with Konva from here on, so layout matches what is drawn.
installKonvaTextMeasure()

export type CardTextField = 'title' | 'description'

interface EntityNodeProps {
  entity: EntityWithRelations
  /** Flagged by change tracking: shows the yellow REVIEW tag. */
  isFlagged?: boolean
  /** Above the foundation with no chain of connections down to it: dashed border and UNTRACED tag. */
  isUntraced?: boolean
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

/** Border by state, in the Slab style: flat ink, heavier when it matters. */
const BORDER = { plain: 2, hovered: 3, selected: 4 }
const UNTRACED_DASH = [6, 4]

const TAG_TEXT = { review: 'REVIEW', untraced: 'UNTRACED' }

/**
 * A card on the canvas, Slab style: white, square, 2px ink border, a band
 * in its layer's colour across the top, a monospace label ("02 · FUNCTIONAL
 * SPEC"), then title and description, never truncated (the card grows to
 * fit). REVIEW (yellow) and UNTRACED (ink) tags sit at the right of the
 * label row. The details button opens the inspector; edge handles (on
 * hover/selection in Select mode) start a connection.
 *
 * Memoised: the canvas passes stable callbacks and plain flags, so a
 * card re-renders only when its own props change. While it is part of a
 * drag it also follows the transient drag offset (see stores/dragStore), and
 * while a connection is being made it tracks whether it is the target under
 * the pointer (stores/connectStore).
 */
export const EntityNode = memo(function EntityNode({
  entity,
  isFlagged = false,
  isUntraced = false,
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
  const tags: string[] = []
  if (isFlagged) tags.push(TAG_TEXT.review)
  if (isUntraced) tags.push(TAG_TEXT.untraced)
  const labelRow = labelRowLayout(cardTypeLabel(entity.layer, def.name), tags)

  const handleDoubleClick = (e: Konva.KonvaEventObject<Event>) => {
    if (!onEditText) return
    const local = e.currentTarget.getRelativePointerPosition()
    onEditText(entity.id, local ? cardFieldAt(layout, local.y) : 'title')
  }

  // Border: connecting source > editing/selected > hovered > plain; dashed when untraced
  const border: LineStyle = connectRole === 'source'
    ? CONNECT_VISUALS.sourceBorder
    : {
        stroke: INK,
        strokeWidth: isEditing || isSelected ? BORDER.selected
          : isHovered && isInteractable ? BORDER.hovered
          : BORDER.plain,
        dash: isUntraced ? UNTRACED_DASH : [],
      }
  // Connect targets get a frame outside the card, so the card's own border still reads
  const outline: OutlineStyle | null = connectRole === 'target'
    ? (isHoverTarget ? CONNECT_VISUALS.hoverTargetOutline : CONNECT_VISUALS.targetOutline)
    : null

  const titleFamily = cardFontFamily(TITLE_FONT.family)
  const bodyFamily = cardFontFamily(BODY_FONT.family)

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
      {outline && (
        <Rect
          x={-outline.offset}
          y={-outline.offset}
          width={width + outline.offset * 2}
          height={height + outline.offset * 2}
          stroke={outline.stroke}
          strokeWidth={outline.strokeWidth}
          dash={outline.dash}
          listening={false}
          perfectDrawEnabled={false}
        />
      )}

      {/* Card surface (also the hit area). Everything here is flat: no
          shadows, and perfectDraw off so a translucent (ghosted) layer
          isn't drawn through an offscreen buffer for every card, every frame */}
      <Rect width={width} height={height} fill={WHITE} perfectDrawEnabled={false} />

      {/* Layer band and the ink rule under it */}
      <Rect width={width} height={BAND_HEIGHT} fill={layerColor(entity.layer)} listening={false} perfectDrawEnabled={false} />
      <Rect y={BAND_HEIGHT} width={width} height={BAND_RULE} fill={INK} listening={false} perfectDrawEnabled={false} />

      {/* "02 · FUNCTIONAL SPEC", then tags at the right */}
      <MonoText
        x={labelRow.label.x}
        y={LABEL_ROW.y}
        height={LABEL_ROW.height}
        text={labelRow.label.text}
        font={LABEL_FONT}
        fill={INK}
      />
      {labelRow.tags.map(tag => {
        const review = tag.text === TAG_TEXT.review
        return (
          <Group key={tag.text} x={tag.x} y={tag.y} listening={false}>
            <Rect
              width={tag.width}
              height={tag.height}
              fill={review ? FLAG_HEX : INK}
              perfectDrawEnabled={false}
            />
            {review && (
              // Flag yellow always gets an ink edge, as in the panels' FlagMark
              <Rect x={0.75} y={0.75} width={tag.width - 1.5} height={tag.height - 1.5} stroke={INK} strokeWidth={1.5} perfectDrawEnabled={false} />
            )}
            <MonoText
              x={TAG.padX}
              y={0}
              height={tag.height}
              text={tag.text}
              font={TAG_FONT}
              fill={review ? INK : WHITE}
            />
          </Group>
        )
      })}

      {/* Title */}
      {editingField !== 'title' && (
        <Text
          x={layout.title.x}
          y={layout.title.y}
          width={layout.title.width}
          text={title}
          fontSize={TITLE_FONT.size}
          lineHeight={TITLE_FONT.lineHeight}
          fontFamily={titleFamily}
          fontStyle="bold"
          fill={INK}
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
          fontFamily={bodyFamily}
          fill={INK_SOFT}
          wrap="word"
          listening={false}
          perfectDrawEnabled={false}
        />
      )}

      {/* Border on top, so the band sits inside it */}
      <Rect
        width={width}
        height={height}
        stroke={border.stroke}
        strokeWidth={border.strokeWidth}
        dash={border.dash}
        listening={false}
        perfectDrawEnabled={false}
      />

      {showDetailsButton && isInteractable && !isEditing && !isConnectionMode && !connectRole && (
        <DetailsButton
          x={width - DETAILS_BUTTON.inset - DETAILS_BUTTON.size}
          y={layout.title.y + (TITLE_FONT.size * TITLE_FONT.lineHeight - DETAILS_BUTTON.size) / 2}
          onPress={() => onOpenDetails?.(entity.id)}
        />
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
 * Four edge handles, small solid ink squares. Pressing one starts a connection drag; the press is kept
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
          <Rect x={-h.hitSize / 2} y={-h.hitSize / 2} width={h.hitSize} height={h.hitSize} fill="transparent" />
          <Rect
            x={-h.size / 2}
            y={-h.size / 2}
            width={h.size}
            height={h.size}
            fill={hovered === a.side ? h.hoverFill : h.fill}
            stroke={hovered === a.side ? h.hoverStroke : undefined}
            strokeWidth={hovered === a.side ? h.hoverStrokeWidth : 0}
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
      {/* Square, ink-edged; inverts on hover like the chrome's icon buttons */}
      <Rect x={1} y={1} width={size - 2} height={size - 2} fill={hover ? INK : WHITE} stroke={INK} strokeWidth={2} />
      {[-5, 0, 5].map(dx => (
        <Rect key={dx} x={size / 2 + dx - 1.5} y={size / 2 - 1.5} width={3} height={3} fill={hover ? WHITE : INK} listening={false} />
      ))}
    </Group>
  )
}
