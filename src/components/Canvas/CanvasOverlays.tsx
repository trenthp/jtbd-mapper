'use client'

import { Line, Rect } from 'react-konva'
import { useCanvasStore } from '@/stores/canvasStore'

/** Far enough to span any visible area; guides don't depend on the viewport. */
const GUIDE_EXTENT = 1e6

/**
 * Alignment guides while dragging. Subscribes to the guides itself so that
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
          stroke="#ff6b35"
          strokeWidth={1}
          dash={[8, 4]}
          strokeScaleEnabled={false}
          opacity={0.8}
          listening={false}
        />
      ))}
    </>
  )
}

/** The rubber band while drag-selecting. Re-renders on its own as it grows. */
export function SelectionRect() {
  const { isActive, startPosition: a, currentPosition: b } = useCanvasStore(s => s.rectangleSelection)
  if (!isActive || !a || !b) return null
  return (
    <Rect
      x={Math.min(a.x, b.x)}
      y={Math.min(a.y, b.y)}
      width={Math.abs(b.x - a.x)}
      height={Math.abs(b.y - a.y)}
      fill="rgba(37, 99, 235, 0.1)"
      stroke="#2563eb"
      strokeWidth={1}
      strokeScaleEnabled={false}
      dash={[5, 5]}
      listening={false}
    />
  )
}
