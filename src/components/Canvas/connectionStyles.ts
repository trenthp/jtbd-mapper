// How a connection line is drawn, by type. Colour says which layers a line
// joins (the layer colour, or a gradient from the source layer's colour to
// the target's); the type is told apart by shape alone, so it reads without
// colour:
//
//   SUPPORTS        solid line
//   DERIVES_FROM    solid line, arrowhead at the target ("source was derived from target")
//   INFORMS         long dashes
//   CONFLICTS_WITH  short ink dashes with an ink ✕ block at the midpoint
//
// A selected connection of any type is drawn in ink, thicker.
import type { ConnectionType } from '@prisma/client'

export interface ConnectionLineStyle {
  dash: number[]
  /** Drawn in ink rather than layer colours. */
  ink: boolean
  /** Arrowhead at the target end. */
  arrow: boolean
  /** ✕ marker at the midpoint. */
  cross: boolean
}

export const CONNECTION_STYLES: Record<ConnectionType, ConnectionLineStyle> = {
  SUPPORTS: { dash: [], ink: false, arrow: false, cross: false },
  DERIVES_FROM: { dash: [], ink: false, arrow: true, cross: false },
  INFORMS: { dash: [12, 7], ink: false, arrow: false, cross: false },
  CONFLICTS_WITH: { dash: [6, 5], ink: true, arrow: false, cross: true },
}

export function connectionStyle(type: string): ConnectionLineStyle {
  return CONNECTION_STYLES[type as ConnectionType] ?? CONNECTION_STYLES.SUPPORTS
}

/** Sizes in world units (so ~px at 100% zoom). */
export const CONNECTION_LINE = {
  width: 3,
  selectedWidth: 5,
  /** Easier to tap than the stroke itself. */
  hitWidth: 14,
  arrow: { length: 13, width: 11 },
  cross: { size: 14, arm: 3.5, strokeWidth: 2 },
}
