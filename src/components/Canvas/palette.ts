// Slab colours for the canvas, which draws with Konva and can't read CSS
// variables. Brand literals come from components/Marketing/brand.ts and
// layer colours from LAYERS in lib/entityTypes.ts (the single sources).
import { layerDef } from '@/lib/entityTypes'
export { INK, PAPER, WHITE, FLAG_HEX } from '@/components/Marketing/brand'

/** Secondary text (card descriptions). */
export const INK_SOFT = '#3a3a3a'

/** A layer's colour: the card band, and connection lines on that layer. */
export function layerColor(layer: number): string {
  return layerDef(layer).color
}
