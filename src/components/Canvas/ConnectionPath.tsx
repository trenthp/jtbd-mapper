'use client'

import { memo } from 'react'
import { Group, Line, Rect } from 'react-konva'
import Konva from 'konva'
import { LayerConnectionWithEntities } from '@/lib/types'
import { useEntityStore } from '@/stores/entityStore'
import { useDragStore } from '@/stores/dragStore'
import { connectionRoute, entityBox, routeDirectionAt, routePointAt, routePoints, type Point } from '@/lib/canvas/geometry'
import { displayedPosition } from '@/lib/canvas/drag'
import { layerOpacity } from './layerVisuals'
import { INK, WHITE, layerColor } from './palette'
import { CONNECTION_LINE, connectionStyle } from './connectionStyles'

interface ConnectionPathProps {
  connection: LayerConnectionWithEntities
  isSelected: boolean
  onNavigateToEntity?: (entityId: string) => void
  onClick: (connectionId: string, e: Konva.KonvaEventObject<MouseEvent>) => void
  onDoubleClick?: (connectionId: string) => void
  currentLayer?: number
}

/** Triangle with its tip at `tip`, pointing along unit vector `dir`. */
function arrowHead(tip: Point, dir: Point, length: number, width: number): number[] {
  const bx = tip.x - dir.x * length, by = tip.y - dir.y * length
  const nx = -dir.y * width / 2, ny = dir.x * width / 2
  return [tip.x, tip.y, bx + nx, by + ny, bx - nx, by - ny]
}

/**
 * A connection: one smooth curve between the facing sides of its two cards
 * (top/bottom when they are mostly stacked, left/right when mostly side by
 * side; see connectionRoute), coloured by layer and shaped by type (see
 * connectionStyles.ts). Reads only its two entities from the store, plus the
 * drag offset when one of them is being dragged, so it re-renders only when
 * an end moves.
 */
export const ConnectionPath = memo(function ConnectionPath({
  connection, isSelected, onClick, onDoubleClick, currentLayer,
}: ConnectionPathProps) {
  const storedFrom = useEntityStore(s => s.entities.get(connection.fromEntityId)) ?? connection.fromEntity
  const storedTo = useEntityStore(s => s.entities.get(connection.toEntityId)) ?? connection.toEntity
  // The drag in progress, but only if it moves one of this line's ends
  const drag = useDragStore(s =>
    s.drag && (s.drag.ids.has(connection.fromEntityId) || s.drag.ids.has(connection.toEntityId)) ? s.drag : null
  )

  if (!storedFrom || !storedTo) return null
  const fromEntity = displayedPosition(storedFrom, drag)
  const toEntity = displayedPosition(storedTo, drag)

  // Each end on the side facing the other card; heights follow each card's content
  const route = connectionRoute(entityBox(fromEntity), entityBox(toEntity))
  if (![route.from.x, route.from.y, route.to.x, route.to.y].every(isFinite)) return null
  // Too short to draw (cards touching or overlapping)
  if (Math.hypot(route.to.x - route.from.x, route.to.y - route.from.y) <= 5) return null

  // A connection fades like the nearer of the layers it touches, so every
  // trace into or out of the current layer reads at full strength. Without a
  // current layer (other layers' groups) the group applies the fade.
  const opacity = isSelected || currentLayer === undefined
    ? 1
    : layerOpacity(Math.min(Math.abs(fromEntity.layer - currentLayer), Math.abs(toEntity.layer - currentLayer)))

  const style = connectionStyle(connection.connectionType)
  const fromColor = layerColor(fromEntity.layer)
  const toColor = layerColor(toEntity.layer)
  const ink = isSelected || style.ink
  // Cross-layer: blend from the source layer's colour to the target's along the line
  const gradient = !ink && fromColor !== toColor
  const width = isSelected ? CONNECTION_LINE.selectedWidth : CONNECTION_LINE.width

  const arrow = style.arrow
    ? arrowHead(route.to, routeDirectionAt(route, 1), CONNECTION_LINE.arrow.length + (isSelected ? 2 : 0), CONNECTION_LINE.arrow.width + (isSelected ? 2 : 0))
    : null
  const mid = style.cross ? routePointAt(route, 0.5) : null
  const { size: crossSize, arm, strokeWidth: crossStroke } = CONNECTION_LINE.cross

  return (
    <Group opacity={opacity}>
      <Line
        points={routePoints(route)}
        bezier
        stroke={ink ? INK : fromColor}
        strokeLinearGradientStartPoint={gradient ? { x: route.from.x, y: route.from.y } : undefined}
        strokeLinearGradientEndPoint={gradient ? { x: route.to.x, y: route.to.y } : undefined}
        strokeLinearGradientColorStops={gradient ? [0, fromColor, 1, toColor] : undefined}
        strokeWidth={width}
        dash={style.dash}
        lineCap="butt"
        perfectDrawEnabled={false}
        hitStrokeWidth={CONNECTION_LINE.hitWidth}
        onClick={(e) => onClick(connection.id, e)}
        onTap={(e) => onClick(connection.id, e as unknown as Konva.KonvaEventObject<MouseEvent>)}
        onDblClick={() => onDoubleClick?.(connection.id)}
        onDblTap={() => onDoubleClick?.(connection.id)}
      />
      {arrow && (
        <Line points={arrow} closed fill={ink ? INK : toColor} listening={false} perfectDrawEnabled={false} />
      )}
      {mid && (
        <Group x={mid.x} y={mid.y} listening={false}>
          <Rect x={-crossSize / 2} y={-crossSize / 2} width={crossSize} height={crossSize} fill={INK} perfectDrawEnabled={false} />
          <Line points={[-arm, -arm, arm, arm]} stroke={WHITE} strokeWidth={crossStroke} perfectDrawEnabled={false} />
          <Line points={[-arm, arm, arm, -arm]} stroke={WHITE} strokeWidth={crossStroke} perfectDrawEnabled={false} />
        </Group>
      )}
    </Group>
  )
})
