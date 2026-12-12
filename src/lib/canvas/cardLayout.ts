// Pure layout for an entity card on the canvas. No React, no Konva — easy to
// test. A card shows its title and description and nothing else (type fields
// and tags are edited in the inspector). Nothing is truncated: the card grows
// to fit its text, but never below CARD_MIN_HEIGHT.
//
// Line counts come from a pluggable `LineCounter`. The default is a
// character-width estimate (used in tests and on the server); the canvas
// installs one that measures with Konva itself (see
// components/Canvas/textMeasure.ts) so that geometry always matches what is
// drawn.

export const CARD_WIDTH = 200
/** Height of a card with nothing but a short title and description. */
export const CARD_MIN_HEIGHT = 120

export const CARD_PADDING = 10
export const CARD_INNER_WIDTH = CARD_WIDTH - CARD_PADDING * 2

/** Font family for card text — shared by Konva, the measurer and the inline editor. */
export const CARD_FONT_FAMILY = 'Arial'

export interface CardFont {
  size: number
  lineHeight: number
  bold: boolean
}

export const TITLE_FONT: CardFont = { size: 13, lineHeight: 1.3, bold: true }
export const BODY_FONT: CardFont = { size: 10, lineHeight: 1.4, bold: false }

/** The "details" button in the card's top-right corner. */
export const DETAILS_BUTTON = { size: 22, inset: 5 }

/** The title wraps short of the details button so the button never covers it. */
export const TITLE_WIDTH = CARD_INNER_WIDTH - (DETAILS_BUTTON.size + DETAILS_BUTTON.inset - CARD_PADDING) - 4

const GAP_TITLE_BODY = 4

/** The subset of an entity the card layout reads. */
export interface CardEntity {
  title?: string | null
  description?: string | null
}

export interface CardTextBox {
  x: number
  y: number
  width: number
  lines: number
  height: number
}

export interface CardLayout {
  width: number
  height: number
  title: CardTextBox
  description: CardTextBox | null
}

export interface CardLayoutOptions {
  /** Reserve a description box even when the description is empty (inline editing). */
  forceDescription?: boolean
}

/** Number of wrapped lines `text` occupies in a box `width` wide. */
export type LineCounter = (text: string, font: CardFont, width: number) => number

/** Estimated average glyph width as a fraction of the font size (Arial). */
function charsPerLine(font: CardFont, width: number): number {
  return Math.max(1, Math.floor(width / (font.size * (font.bold ? 0.6 : 0.55))))
}

/** Greedy word-wrap estimate of how many lines `text` needs at `perLine` chars. */
export function estimateLines(text: string, perLine: number): number {
  let lines = 0
  for (const para of text.split('\n')) {
    const words = para.split(/\s+/).filter(Boolean)
    if (words.length === 0) { lines += 1; continue }
    let current = 0
    let n = 1
    for (const w of words) {
      const len = w.length
      if (current === 0) current = len
      else if (current + 1 + len <= perLine) current += 1 + len
      else { n += 1; current = len }
      // Very long words wrap by character
      while (current > perLine) { n += 1; current -= perLine }
    }
    lines += n
  }
  return Math.max(1, lines)
}

const estimateLineCount: LineCounter = (text, font, width) => estimateLines(text, charsPerLine(font, width))

let lineCounter: LineCounter = estimateLineCount
const lineCache = new Map<string, number>()
const LINE_CACHE_LIMIT = 5000

/**
 * Replace how lines are counted (pass `null` to restore the estimate). The
 * canvas installs a Konva-backed counter so card heights match the rendered
 * text exactly.
 */
export function setLineCounter(counter: LineCounter | null): void {
  lineCounter = counter ?? estimateLineCount
  lineCache.clear()
}

/** Lines `text` wraps to — cached, since layout runs on every drag frame. */
export function countLines(text: string, font: CardFont, width: number): number {
  const key = `${font.size}|${font.bold ? 1 : 0}|${width}|${text}`
  let n = lineCache.get(key)
  if (n === undefined) {
    n = Math.max(1, lineCounter(text, font, width))
    if (lineCache.size >= LINE_CACHE_LIMIT) lineCache.clear()
    lineCache.set(key, n)
  }
  return n
}

export function lineHeightPx(font: CardFont): number {
  return font.size * font.lineHeight
}

/**
 * Layout of a card. Measures exactly the strings the card renders (`title`,
 * and `description` when it has any non-whitespace content).
 */
export function cardLayout(entity: CardEntity, options: CardLayoutOptions = {}): CardLayout {
  let y = CARD_PADDING

  const titleLines = countLines(entity.title || ' ', TITLE_FONT, TITLE_WIDTH)
  const title: CardTextBox = {
    x: CARD_PADDING, y, width: TITLE_WIDTH, lines: titleLines, height: titleLines * lineHeightPx(TITLE_FONT),
  }
  y += title.height

  let description: CardTextBox | null = null
  const desc = entity.description ?? ''
  if (desc.trim() !== '' || options.forceDescription) {
    y += GAP_TITLE_BODY
    const lines = countLines(desc || ' ', BODY_FONT, CARD_INNER_WIDTH)
    description = { x: CARD_PADDING, y, width: CARD_INNER_WIDTH, lines, height: lines * lineHeightPx(BODY_FONT) }
    y += description.height
  }

  y += CARD_PADDING
  return { width: CARD_WIDTH, height: Math.max(CARD_MIN_HEIGHT, Math.ceil(y)), title, description }
}

/** Which text box a point (in card-local coordinates) falls in, for double-click editing. */
export function cardFieldAt(layout: CardLayout, localY: number): 'title' | 'description' {
  return localY <= layout.title.y + layout.title.height + GAP_TITLE_BODY / 2 ? 'title' : 'description'
}

/** Card height for geometry (anchors, snapping, selection). */
export function entityHeight(entity: CardEntity): number {
  return cardLayout(entity).height
}
