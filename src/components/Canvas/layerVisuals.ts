import { ReconciliationState, ReconciliationStatus } from '@prisma/client'

/** Opacity by distance from the current layer: 0 → 1, ±1 → 0.45, ±2 → 0.3, ±3 → 0.2 (and beyond). */
const LAYER_FALLOFF = [1, 0.45, 0.3, 0.2]

/**
 * How visible a layer `distance` layers away from the current one is. Applied
 * once, to the whole layer (cards and their connections), so nearer layers
 * read clearly and farther ones recede. Faded layers keep their colours, so
 * the stack still reads by colour.
 */
export function layerOpacity(distance: number): number {
  const d = Math.abs(Math.round(distance))
  return LAYER_FALLOFF[Math.min(d, LAYER_FALLOFF.length - 1)]
}

/** Whether a card shows the yellow REVIEW tag (flagged by change tracking). */
export function isFlaggedForReview(reconciliation?: ReconciliationStatus): boolean {
  const state = reconciliation?.state
  return state === ReconciliationState.NEEDS_ATTENTION || state === ReconciliationState.DOWNSTREAM_IMPACT
}
