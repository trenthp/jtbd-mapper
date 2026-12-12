import { ReconciliationState, ReconciliationStatus } from '@prisma/client'

export type LayerContext = 'current' | 'other'

/** Opacity by distance from the current layer: 0 → 1, ±1 → 0.45, ±2 → 0.3, ±3 → 0.2 (and beyond). */
const LAYER_FALLOFF = [1, 0.45, 0.3, 0.2]

/**
 * How visible a layer `distance` layers away from the current one is. Applied
 * once, to the whole layer (cards and their connections), so nearer layers
 * read clearly and farther ones recede.
 */
export function layerOpacity(distance: number): number {
  const d = Math.abs(Math.round(distance))
  return LAYER_FALLOFF[Math.min(d, LAYER_FALLOFF.length - 1)]
}

const LAYER_TINTS: Record<number, string> = {
  1: 'rgba(59, 130, 246, 0.02)', // blue
  2: 'rgba(34, 197, 94, 0.02)', // green
  3: 'rgba(168, 85, 247, 0.02)', // purple
  4: 'rgba(251, 146, 60, 0.02)', // orange
}

export function getLayerBackgroundColor(layer: number): string {
  return LAYER_TINTS[layer] ?? 'rgba(156, 163, 175, 0.02)'
}

export interface EntityVisualStyle {
  borderColor: string
  borderStyle: 'solid' | 'dashed' | 'dotted'
  /** Opacity of the card body. Layer fading is applied separately (see layerOpacity). */
  opacity: number
  highlight: boolean
}

export interface EntityVisualInput {
  reconciliation?: ReconciliationStatus
  isSelected: boolean
  isConnectionSource: boolean
  context: LayerContext
}

/** Border/opacity for an entity node given its reconciliation state and context. */
export function getEntityVisual({
  reconciliation,
  isSelected,
  isConnectionSource,
  context,
}: EntityVisualInput): EntityVisualStyle {
  const isCurrent = context === 'current'

  if (isConnectionSource && isCurrent) {
    return { borderColor: '#10b981', borderStyle: 'solid', opacity: 1, highlight: true }
  }

  switch (reconciliation?.state ?? ReconciliationState.SYNCED) {
    case ReconciliationState.NEEDS_ATTENTION:
      return {
        borderColor: '#ff6b6b',
        borderStyle: 'dashed',
        opacity: 1,
        highlight: isCurrent,
      }
    case ReconciliationState.DOWNSTREAM_IMPACT:
      return {
        // Stronger amber than the old #ffd93d, which vanished on yellow cards.
        // Flagged cards stay opaque: translucency now means "another layer".
        borderColor: '#f59e0b',
        borderStyle: 'dotted',
        opacity: 1,
        highlight: false,
      }
    default:
      return {
        borderColor: isSelected && isCurrent ? '#2563eb' : '#4ecdc4',
        borderStyle: 'solid',
        opacity: 1,
        highlight: isCurrent && isSelected,
      }
  }
}
