'use client'

import { memo } from 'react'
import { Shape } from 'react-konva'
import Konva from 'konva'
import { GridSettings } from '@/lib/types'
import { gridLines, visibleWorldRect } from '@/lib/canvas/geometry'

interface CanvasGridProps {
  gridSettings: GridSettings
}

/** Dots at least this far apart on screen; closer than that, every other one is dropped. */
const MIN_DOT_SPACING_PX = 14
/** Side of each square dot, in screen pixels. */
const DOT_PX = 2

/**
 * The background dot grid (square dots at the grid intersections), drawn as
 * a single shape that reads the stage's current transform each time it is
 * drawn. It follows pans, pinches and zoom tweens without any React
 * re-render, and thins itself out when zoomed out so the number of dots
 * stays bounded. One path, one fill.
 */
export const CanvasGrid = memo(function CanvasGrid({ gridSettings }: CanvasGridProps) {
  if (!gridSettings.isVisible) return null
  const { gridSize, gridColor, gridOpacity } = gridSettings

  const sceneFunc = (ctx: Konva.Context, shape: Konva.Shape) => {
    const stage = shape.getStage()
    if (!stage) return
    const scale = stage.scaleX()
    const rect = visibleWorldRect({ x: stage.x(), y: stage.y(), scale }, stage.width(), stage.height())
    const { xs, ys } = gridLines(rect, gridSize, scale, MIN_DOT_SPACING_PX)
    const d = DOT_PX / scale // constant screen size at any zoom
    ctx.beginPath()
    for (const x of xs) for (const y of ys) ctx.rect(x - d / 2, y - d / 2, d, d)
    ctx.setAttr('fillStyle', gridColor)
    ctx.fill()
  }

  return <Shape sceneFunc={sceneFunc} opacity={gridOpacity} listening={false} perfectDrawEnabled={false} />
})
