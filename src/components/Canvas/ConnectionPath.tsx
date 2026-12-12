'use client'

import { Line, Group } from 'react-konva'
import Konva from 'konva'
import { LayerConnectionWithEntities } from '@/lib/types'
import { useEntityStore } from '@/stores/entityStore'
import { getConnectionPointPosition } from '@/lib/canvas/geometry'
import { layerOpacity } from './layerVisuals'

interface ConnectionPathProps {
  connection: LayerConnectionWithEntities
  isSelected: boolean
  isDraggedConnection?: boolean
  onNavigateToEntity?: (entityId: string) => void
  onClick: (connectionId: string, e: Konva.KonvaEventObject<MouseEvent>) => void
  onDoubleClick?: (connectionId: string) => void
  currentLayer?: number
}

export function ConnectionPath({ connection, isSelected, isDraggedConnection, onClick, onDoubleClick, currentLayer }: ConnectionPathProps) {
  const entities = useEntityStore(s => s.entities)
  
  // Get current entity positions from the store instead of cached connection entities
  const fromEntity = entities.get(connection.fromEntityId) || connection.fromEntity
  const toEntity = entities.get(connection.toEntityId) || connection.toEntity

  // Defensive check for entity existence
  if (!fromEntity || !toEntity) {
    return null
  }

  // Static entity positions (no real-time dragging updates); anchors follow
  // each card's own height.
  const start = getConnectionPointPosition(fromEntity, 'right')
  const end = getConnectionPointPosition(toEntity, 'left')
  const { x: startX, y: startY } = start
  const { x: endX, y: endY } = end

  // Simple straight line points
  const getLinePoints = (): number[] => {
    return [start.x, start.y, end.x, end.y]
  }

  // Simplified color scheme
  const getConnectionColor = (): string => {
    // Gray out if connection involves a dragged entity
    if (isDraggedConnection) return '#9ca3af' // gray-400

    if (isSelected) return '#2563eb' // blue-600

    // Simple gray color for all connections
    return '#6b7280' // gray-500
  }

  // Simplified stroke width
  const getStrokeWidth = (): number => {
    return isSelected ? 3 : 2
  }

  // Opacity: a connection fades like the farther of the layers it touches.
  // Without a current layer (other layers' groups) the group applies the fade.
  const getConnectionOpacity = (): number => {
    if (isDraggedConnection) return 0.4
    if (isSelected || currentLayer === undefined) return 1
    const distance = Math.max(Math.abs(fromEntity.layer - currentLayer), Math.abs(toEntity.layer - currentLayer))
    return layerOpacity(distance)
  }

  // Defensive check to prevent zero-dimension rendering
  if (!isFinite(startX) || !isFinite(startY) || !isFinite(endX) || !isFinite(endY) ||
      startX === endX && startY === endY ||
      Math.abs(startX - endX) < 1 && Math.abs(startY - endY) < 1) {
    return null
  }

  const linePoints = getLinePoints()

  // Additional check for valid line points
  if (!linePoints || linePoints.length < 4 || linePoints.some(point => !isFinite(point) || isNaN(point))) {
    return null
  }
  
  const color = getConnectionColor()
  const strokeWidth = getStrokeWidth()
  const opacity = getConnectionOpacity()

  // Ensure stroke width is valid
  if (!strokeWidth || strokeWidth <= 0 || !isFinite(strokeWidth)) {
    return null
  }

  return (
    <Group>
      {/* Simple straight connection line */}
      {linePoints && linePoints.length >= 4 && Math.abs(startX - endX) > 5 && (
        <Line
          points={linePoints}
          stroke={color}
          strokeWidth={strokeWidth}
          lineCap="round"
          lineJoin="round"
          opacity={opacity}
          onClick={(e) => onClick(connection.id, e)}
          onTap={(e) => onClick(connection.id, e as Konva.KonvaEventObject<MouseEvent>)}
          onDblClick={() => onDoubleClick?.(connection.id)}
          onDbltap={() => onDoubleClick?.(connection.id)}
        />
      )}
    </Group>
  )
}