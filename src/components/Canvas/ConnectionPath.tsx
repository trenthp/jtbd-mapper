'use client'

import { memo } from 'react'
import { Line } from 'react-konva'
import Konva from 'konva'
import { LayerConnectionWithEntities } from '@/lib/types'
import { useEntityStore } from '@/stores/entityStore'
import { useDragStore } from '@/stores/dragStore'
import { getConnectionPointPosition } from '@/lib/canvas/geometry'
import { displayedPosition } from '@/lib/canvas/drag'
import { layerOpacity } from './layerVisuals'

interface ConnectionPathProps {
  connection: LayerConnectionWithEntities
  isSelected: boolean
  onNavigateToEntity?: (entityId: string) => void
  onClick: (connectionId: string, e: Konva.KonvaEventObject<MouseEvent>) => void
  onDoubleClick?: (connectionId: string) => void
  currentLayer?: number
}

/**
 * A straight line from the right edge of one card to the left edge of the
 * other. Reads only its two entities from the store, plus the drag offset
 * when one of them is being dragged, so it re-renders only when an end moves.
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

  // Anchors follow each card's own height
  const start = getConnectionPointPosition(fromEntity, 'right')
  const end = getConnectionPointPosition(toEntity, 'left')
  if (![start.x, start.y, end.x, end.y].every(isFinite)) return null
  // Too short to draw (cards touching or overlapping horizontally)
  if (Math.abs(start.x - end.x) <= 5) return null

  // A connection fades like the farther of the layers it touches. Without a
  // current layer (other layers' groups) the group applies the fade.
  const opacity = isSelected || currentLayer === undefined
    ? 1
    : layerOpacity(Math.max(Math.abs(fromEntity.layer - currentLayer), Math.abs(toEntity.layer - currentLayer)))

  return (
    <Line
      points={[start.x, start.y, end.x, end.y]}
      stroke={isSelected ? '#2563eb' /* blue-600 */ : '#6b7280' /* gray-500 */}
      strokeWidth={isSelected ? 3 : 2}
      lineCap="round"
      lineJoin="round"
      opacity={opacity}
      perfectDrawEnabled={false}
      // Easier to tap than the 2px stroke
      hitStrokeWidth={12}
      onClick={(e) => onClick(connection.id, e)}
      onTap={(e) => onClick(connection.id, e as unknown as Konva.KonvaEventObject<MouseEvent>)}
      onDblClick={() => onDoubleClick?.(connection.id)}
      onDblTap={() => onDoubleClick?.(connection.id)}
    />
  )
})
