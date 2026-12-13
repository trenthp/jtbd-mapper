'use client'

import { memo } from 'react'
import { Shape } from 'react-konva'
import Konva from 'konva'
import { GridSettings } from '@/lib/types'
import { gridLines, visibleWorldRect } from '@/lib/canvas/geometry'

interface CanvasGridProps {
  gridSettings: GridSettings
}

/**
 * The background grid, drawn as a single shape that reads the stage's
 * current transform each time it is drawn. It follows pans, pinches and zoom
 * tweens without any React re-render, and thins itself out when zoomed out
 * so the number of lines stays bounded.
 */
export const CanvasGrid = memo(function CanvasGrid({ gridSettings }: CanvasGridProps) {
  if (!gridSettings.isVisible) return null
  const { gridSize, gridColor, gridOpacity } = gridSettings

  const sceneFunc = (ctx: Konva.Context, shape: Konva.Shape) => {
    const stage = shape.getStage()
    if (!stage) return
    const scale = stage.scaleX()
    const rect = visibleWorldRect({ x: stage.x(), y: stage.y(), scale }, stage.width(), stage.height())
    const { xs, ys } = gridLines(rect, gridSize, scale)
    ctx.beginPath()
    for (const x of xs) { ctx.moveTo(x, rect.top); ctx.lineTo(x, rect.bottom) }
    for (const y of ys) { ctx.moveTo(rect.left, y); ctx.lineTo(rect.right, y) }
    ctx.setAttr('strokeStyle', gridColor)
    ctx.setAttr('lineWidth', 1 / scale) // one screen pixel at any zoom
    ctx.stroke()
  }

  return <Shape sceneFunc={sceneFunc} opacity={gridOpacity} listening={false} perfectDrawEnabled={false} />
})
