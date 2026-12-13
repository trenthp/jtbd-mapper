// Every colour and size used while making a connection, in one place. Plain
// for now (blue = in progress, green = valid target); the visual restyle
// will replace these values.

export type ConnectRole = 'source' | 'target' | 'invalid'

interface LineStyle {
  stroke: string
  strokeWidth: number
  dash: number[]
}

export const CONNECT_VISUALS: {
  source: LineStyle
  target: LineStyle
  hoverTarget: LineStyle
  invalidOpacity: number
  preview: LineStyle
  previewOnTarget: LineStyle
  handle: { radius: number; hitRadius: number; fill: string; stroke: string; strokeWidth: number; hoverFill: string }
  raisedLabel: { fontSize: number; fill: string; offsetY: number }
} = {
  /** The card a connection starts from. */
  source: { stroke: '#2563eb', strokeWidth: 4, dash: [] },
  /** A card the connection may end on. */
  target: { stroke: '#10b981', strokeWidth: 2, dash: [6, 4] },
  /** A valid target under the pointer. */
  hoverTarget: { stroke: '#10b981', strokeWidth: 4, dash: [] },
  /** Opacity of current-layer cards that can't be connected to. */
  invalidOpacity: 0.3,

  /** The line following the pointer. */
  preview: { stroke: '#2563eb', strokeWidth: 2, dash: [6, 4] },
  /** The line when it would land on a valid target. */
  previewOnTarget: { stroke: '#10b981', strokeWidth: 3, dash: [] },

  /** Edge handles in Select mode, in screen pixels (constant at any zoom). */
  handle: { radius: 6, hitRadius: 16, fill: '#ffffff', stroke: '#2563eb', strokeWidth: 2, hoverFill: '#2563eb' },

  /** Label over a raised card from a neighbouring layer. */
  raisedLabel: { fontSize: 11, fill: '#047857', offsetY: 16 },
}
