'use client'

import { Line, Rect } from 'react-konva'
import { useCanvasStore } from '@/stores/canvasStore'
import { INK } from './palette'

/** Far enough to span any visible area; guides don't depend on the viewport. */
const GUIDE_EXTENT = 1e6

/**
 * Alignment guides while dragging: thin dashed ink. Subscribes to the guides itself so that
 * updating them re-renders only this, not the canvas. Stroke and dash are in
 * screen pixels (strokeScaleEnabled=false), so no zoom dependency either.
 */
export function SnapGuides() {
  const guides = useCanvasStore(s => s.snappingState.activeGuides)
  return (
    <>
      {guides.map(guide => (
        <Line
          key={guide.id}
          points={guide.type === 'vertical'
            ? [guide.position, -GUIDE_EXTENT, guide.position, GUIDE_EXTENT]
            : [-GUIDE_EXTENT, guide.position, GUIDE_EXTENT, guide.position]}
          stroke={INK}
          strokeWidth={1}
          dash={[4, 4]}
          strokeScaleEnabled={false}
          listening={false}
        />
      ))}
    </>
  )
}

/** The rubber band while drag-selecting: flat ink, dashed, a faint ink wash. Re-renders on its own as it grows. */
export function SelectionRect() {
  const { isActive, startPosition: a, currentPosition: b } = useCanvasStore(s => s.rectangleSelection)
  if (!isActive || !a || !b) return null
  return (
    <Rect
      x={Math.min(a.x, b.x)}
      y={Math.min(a.y, b.y)}
      width={Math.abs(b.x - a.x)}
      height={Math.abs(b.y - a.y)}
      fill="rgba(11, 11, 11, 0.05)"
      stroke={INK}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      dash={[4, 3]}
      listening={false}
    />
  )
}
