import Konva from 'konva'
import { setLineCounter, CARD_FONT_FAMILY, type LineCounter } from '@/lib/canvas/cardLayout'

/**
 * Counts wrapped lines with a detached Konva.Text configured exactly like the
 * card's text nodes, so card heights (and everything geometry derives from
 * them) match what Konva draws. cardLayout caches the results.
 */
let probe: Konva.Text | null = null

const konvaLineCounter: LineCounter = (text, font, width) => {
  probe ??= new Konva.Text({ fontFamily: CARD_FONT_FAMILY, wrap: 'word', padding: 0 })
  probe.setAttrs({
    text,
    width,
    fontSize: font.size,
    lineHeight: font.lineHeight,
    fontStyle: font.bold ? 'bold' : 'normal',
  })
  return probe.textArr.length
}

let installed = false

/** Switch card layout from the character estimate to Konva measurement (browser only). */
export function installKonvaTextMeasure(): void {
  if (installed || typeof document === 'undefined') return
  installed = true
  setLineCounter(konvaLineCounter)
}
