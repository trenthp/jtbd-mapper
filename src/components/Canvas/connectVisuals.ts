// Every colour and size used while making a connection, in one place, in
// the Slab language: ink only, flat, square. Layer colour is reserved for
// what a card or line belongs to, and yellow for review flags.
import { INK, WHITE } from './palette'

export type ConnectRole = 'source' | 'target' | 'invalid'

export interface LineStyle {
  stroke: string
  strokeWidth: number
  dash: number[]
}

/** A frame drawn `offset` px outside a card. */
export interface OutlineStyle extends LineStyle {
  offset: number
}

export const CONNECT_VISUALS: {
  sourceBorder: LineStyle
  targetOutline: OutlineStyle
  hoverTargetOutline: OutlineStyle
  invalidOpacity: number
  preview: LineStyle
  previewOnTarget: LineStyle
  handle: { size: number; hitSize: number; fill: string; hoverFill: string; hoverStroke: string; hoverStrokeWidth: number }
  raisedLabel: { fontSize: number; height: number; padX: number; offsetY: number; fill: string; text: string; swatch: number }
} = {
  /** The card a connection starts from: a heavy ink border. */
  sourceBorder: { stroke: INK, strokeWidth: 3, dash: [] },
  /** A card the connection may end on: a dashed ink frame just outside it. */
  targetOutline: { stroke: INK, strokeWidth: 1.5, dash: [6, 4], offset: 5 },
  /** A valid target under the pointer: the frame goes solid and heavy. */
  hoverTargetOutline: { stroke: INK, strokeWidth: 3, dash: [], offset: 5 },
  /** Opacity of current-layer cards that can't be connected to. */
  invalidOpacity: 0.3,

  /** The curve following the pointer. */
  preview: { stroke: INK, strokeWidth: 2, dash: [6, 4] },
  /** The curve when it would land on a valid target. */
  previewOnTarget: { stroke: INK, strokeWidth: 3, dash: [] },

  /** Edge handles in Select mode: small solid ink squares, in screen pixels (constant at any zoom). */
  handle: { size: 10, hitSize: 32, fill: INK, hoverFill: WHITE, hoverStroke: INK, hoverStrokeWidth: 2 },

  /** Ink tag over a raised card from a neighbouring layer, with a swatch of its layer colour. */
  raisedLabel: { fontSize: 10, height: 18, padX: 6, offsetY: 24, fill: INK, text: WHITE, swatch: 8 },
}
