'use client'

import Konva from 'konva'
import { useMemo } from 'react'
import { Stage, Layer, Rect, Circle } from 'react-konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { ENTITY_WIDTH, entityCenter, entityHeight } from '@/lib/canvas/geometry'
import { INK, PAPER, layerColor } from './palette'

interface CanvasMinimapProps {
  width?: number
  height?: number
  canvasWidth: number
  canvasHeight: number
  onViewportChange: (x: number, y: number) => void
}

export function CanvasMinimap({
  width = 200,
  height = 150,
  canvasWidth,
  canvasHeight,
  onViewportChange
}: CanvasMinimapProps) {
  const viewport = useCanvasStore(s => s.viewport)
  const entities = useEntityStore(s => s.entities)

  // Calculate minimap scale and bounds
  const entitiesArray = useMemo(() => Array.from(entities.values()), [entities])
  const { minX, minY, minimapScale } = useMemo(() => {
    if (entitiesArray.length === 0) {
      return {
        minX: 0,
        maxX: 1000,
        minY: 0,
        maxY: 1000,
        minimapScale: 0.1
      }
    }

    const padding = 200
    const minX = Math.min(...entitiesArray.map(e => e.positionX)) - padding
    const maxX = Math.max(...entitiesArray.map(e => e.positionX + ENTITY_WIDTH)) + padding
    const minY = Math.min(...entitiesArray.map(e => e.positionY)) - padding
    const maxY = Math.max(...entitiesArray.map(e => e.positionY + entityHeight(e))) + padding

    const contentWidth = maxX - minX
    const contentHeight = maxY - minY

    const scaleX = width / contentWidth
    const scaleY = height / contentHeight
    const minimapScale = Math.min(scaleX, scaleY, 0.2) // Max scale of 0.2

    return { minX, maxX, minY, maxY, minimapScale }
  }, [entitiesArray, width, height])

  // Calculate viewport rectangle in minimap coordinates
  const viewportRect = useMemo(() => {
    const viewportWorldWidth = canvasWidth / viewport.zoom
    const viewportWorldHeight = canvasHeight / viewport.zoom
    const viewportWorldX = -viewport.x / viewport.zoom
    const viewportWorldY = -viewport.y / viewport.zoom

    return {
      x: (viewportWorldX - minX) * minimapScale,
      y: (viewportWorldY - minY) * minimapScale,
      width: viewportWorldWidth * minimapScale,
      height: viewportWorldHeight * minimapScale
    }
  }, [viewport, canvasWidth, canvasHeight, minX, minY, minimapScale])

  // Handle minimap click to navigate
  const handleMinimapClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const pointer = e.target.getStage()?.getPointerPosition()
    if (!pointer) return

    // Convert minimap coordinates to world coordinates
    const worldX = (pointer.x / minimapScale) + minX
    const worldY = (pointer.y / minimapScale) + minY

    // Center the viewport on the clicked position
    const newViewportX = -(worldX * viewport.zoom) + canvasWidth / 2
    const newViewportY = -(worldY * viewport.zoom) + canvasHeight / 2

    onViewportChange(newViewportX, newViewportY)
  }

  return (
    <div className="absolute top-4 right-4 bg-white border-2 border-ink overflow-hidden">
      <div className="mono-label px-2 py-1 text-ink border-b-2 border-ink">
        Navigation
      </div>
      <Stage
        width={width}
        height={height}
        onClick={handleMinimapClick}
        style={{ cursor: 'pointer' }}
      >
        <Layer>
          {/* Background */}
          <Rect
            x={0}
            y={0}
            width={width}
            height={height}
            fill={PAPER}
          />

          {/* Entities as small dots */}
          {entitiesArray.map(entity => (
            <Circle
              key={entity.id}
              x={(entityCenter(entity).x - minX) * minimapScale}
              y={(entityCenter(entity).y - minY) * minimapScale}
              radius={2}
              fill={layerColor(entity.layer)}
            />
          ))}

          {/* Viewport indicator */}
          <Rect
            x={Math.max(0, Math.min(width - viewportRect.width, viewportRect.x))}
            y={Math.max(0, Math.min(height - viewportRect.height, viewportRect.y))}
            width={Math.min(width, viewportRect.width)}
            height={Math.min(height, viewportRect.height)}
            fill="rgba(11, 11, 11, 0.06)"
            stroke={INK}
            strokeWidth={1}
            dash={[3, 3]}
          />
        </Layer>
      </Stage>
    </div>
  )
}