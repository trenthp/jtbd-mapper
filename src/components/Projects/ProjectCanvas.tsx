'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { LayerCanvas } from '@/components/Canvas/LayerCanvas'
import { CanvasToolStrip } from '@/components/Workspace/CanvasToolStrip'
import { LayerNav } from '@/components/Workspace/LayerNav'
import { useCanvasStore } from '@/stores/canvasStore'
import { useEntityStore } from '@/stores/entityStore'
import { ENTITY_WIDTH, ENTITY_HEIGHT, entityBox, findFreeSpot } from '@/lib/canvas/geometry'

interface ProjectCanvasProps {
  currentLayer: number
  onCreateEntity: (type: string, position: { x: number; y: number }) => void
  onCreateConnection: (fromEntityId: string, toEntityId: string) => Promise<unknown>
  onNavigateToEntity: (entityId: string) => void
}

/** Measures its container and hosts the canvas plus the floating tool strip. */
export function ProjectCanvas({ currentLayer, onCreateEntity, onCreateConnection, onNavigateToEntity }: ProjectCanvasProps) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) setDimensions({ width: rect.width, height: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Place new entities at the centre of the visible area, nudged to the
  // nearest spot clear of every card on every layer (other layers show through)
  const createAtCenter = useCallback((type: string) => {
    const { viewport } = useCanvasStore.getState()
    const centre = {
      x: (dimensions.width / 2 - viewport.x) / viewport.zoom - ENTITY_WIDTH / 2,
      y: (dimensions.height / 2 - viewport.y) / viewport.zoom - ENTITY_HEIGHT / 2,
    }
    const occupied = Array.from(useEntityStore.getState().entities.values()).map(entityBox)
    onCreateEntity(type, findFreeSpot(centre, { width: ENTITY_WIDTH, height: ENTITY_HEIGHT }, occupied))
  }, [dimensions, onCreateEntity])

  return (
    <div ref={containerRef} className="absolute inset-0">
      {dimensions.width > 0 && dimensions.height > 0 ? (
        <LayerCanvas
          width={dimensions.width}
          height={dimensions.height}
          layer={currentLayer}
          onCreateConnection={onCreateConnection}
          onNavigateToEntity={onNavigateToEntity}
        />
      ) : (
        <div className="w-full h-full bg-paper flex items-center justify-center mono-label text-ink-soft">Loading canvas…</div>
      )}
      <LayerNav />
      <CanvasToolStrip onCreateEntity={createAtCenter} />
    </div>
  )
}
