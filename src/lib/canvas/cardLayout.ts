// Pure layout for an entity card on the canvas. No React, no Konva — easy to
// test. Top to bottom a card is: a band in its layer's colour with an ink
// rule under it, a monospace label row ("02 · FUNCTIONAL SPEC" plus any
// UNTRACED / REVIEW tags), the title, and the description. Type fields and
// tags are edited in the inspector. Title and description are never
// truncated: the card grows to fit them, but never below CARD_MIN_HEIGHT.
// Only the one-line type label is cut with "…" when tags crowd it.
//
// Line counts come from a pluggable `LineCounter`. The default is a
// character-width estimate (used in tests and on the server); the canvas
// installs one that measures with Konva itself (see
// components/Canvas/textMeasure.ts) so that geometry always matches what is
// drawn.

export const CARD_WIDTH = 240
/** Height of a card with nothing but a short title. */
export const CARD_MIN_HEIGHT = 104

export const CARD_PADDING = 12
export const CARD_INNER_WIDTH = CARD_WIDTH - CARD_PADDING * 2

/** The solid layer-colour band across the top of the card… */
export const BAND_HEIGHT = 10
/** …and the ink rule under it. */
export const BAND_RULE = 1

export type FontRole = 'sans' | 'mono'

/**
 * Font stacks for card text, by role. Defaults name the brand fonts; the
 * canvas replaces them with the families next/font actually registered (see
 * components/Canvas/textMeasure.ts), since Konva needs real family names
 * rather than CSS variables. Konva, the line measurer and the inline editor
 * all read them from here.
 */
const DEFAULT_FAMILIES: Record<FontRole, string> = {
  sans: 'Archivo, ui-sans-serif, system-ui, sans-serif',
  mono: "'JetBrains Mono', ui-monospace, monospace",
}
let fontFamilies: Record<FontRole, string> = { ...DEFAULT_FAMILIES }

export function cardFontFamily(role: FontRole): string {
  return fontFamilies[role]
}

/** Replace the font stacks (pass `null` to restore the defaults). Clears cached line counts. */
export function setCardFontFamilies(families: Partial<Record<FontRole, string>> | null): void {
  fontFamilies = { ...DEFAULT_FAMILIES, ...(families ?? {}) }
  lineCache.clear()
}

export interface CardFont {
  family: FontRole
  size: number
  lineHeight: number
  bold: boolean
}

export const TITLE_FONT: CardFont = { family: 'sans', size: 16, lineHeight: 1.25, bold: true }
export const BODY_FONT: CardFont = { family: 'sans', size: 13, lineHeight: 1.4, bold: false }

/** Single-line monospace text (the type label and tags). */
export interface MonoFont {
  size: number
  /** Extra space after every character, in px (~0.06em). */
  letterSpacing: number
  weight: number
}

/** Advance width of a JetBrains Mono glyph as a fraction of the font size
 *  (600/1000 units; most monospace fallbacks are within a few percent). */
export const MONO_ADVANCE = 0.6

export const LABEL_FONT: MonoFont = { size: 11, letterSpacing: 0.66, weight: 500 }
export const TAG_FONT: MonoFont = { size: 10, letterSpacing: 0.6, weight: 700 }

/** The label row: "02 · FUNCTIONAL SPEC" on the left, tags on the right. */
export const LABEL_ROW = { y: BAND_HEIGHT + BAND_RULE + 8, height: 16 }
export const TAG = { height: 16, padX: 4, gap: 4 }

/** The "details" button at the right of the first title line. */
export const DETAILS_BUTTON = { size: 22, inset: CARD_PADDING - 4 }

/** The title wraps short of the details button so the button never covers it. */
export const TITLE_WIDTH = CARD_INNER_WIDTH - DETAILS_BUTTON.size

const GAP_LABEL_TITLE = 8
const GAP_TITLE_BODY = 6
const TITLE_Y = LABEL_ROW.y + LABEL_ROW.height + GAP_LABEL_TITLE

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

/** Estimated average glyph width as a fraction of the font size (Archivo). */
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
  const key = `${font.family}|${font.size}|${font.bold ? 1 : 0}|${width}|${text}`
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
  let y = TITLE_Y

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

// ---- label row ----

/** Width of `text` set in a monospace `font`, letter spacing included. */
export function monoTextWidth(text: string, font: MonoFont): number {
  const n = Array.from(text).length
  return n * (font.size * MONO_ADVANCE + font.letterSpacing)
}

/** `text` cut to fit `width` in a monospace `font`, ending in "…" if it was cut. */
export function fitMonoText(text: string, font: MonoFont, width: number): string {
  const chars = Array.from(text)
  const per = font.size * MONO_ADVANCE + font.letterSpacing
  const max = Math.floor((width + font.letterSpacing) / per)
  if (chars.length <= max) return text
  if (max <= 1) return max === 1 ? '…' : ''
  return chars.slice(0, max - 1).join('').trimEnd() + '…'
}

/** The card's type label: layer number and type name, e.g. "02 · FUNCTIONAL SPEC". */
export function cardTypeLabel(layer: number, typeName: string): string {
  return `${String(layer).padStart(2, '0')} · ${typeName.toUpperCase()}`
}

export interface CardTagBox {
  text: string
  x: number
  y: number
  width: number
  height: number
}

export interface LabelRowLayout {
  label: { text: string; x: number; y: number; width: number }
  tags: CardTagBox[]
}

/**
 * The label row: tags right-aligned (left to right in the order given), the
 * type label filling the rest and cut with "…" if the tags leave it too
 * little room. Everything here is monospace, so widths are exact without
 * measuring.
 */
export function labelRowLayout(label: string, tags: string[] = []): LabelRowLayout {
  const right = CARD_WIDTH - CARD_PADDING
  let x = right
  const boxes: CardTagBox[] = []
  for (let i = tags.length - 1; i >= 0; i--) {
    const width = Math.ceil(monoTextWidth(tags[i], TAG_FONT) - TAG_FONT.letterSpacing + TAG.padX * 2)
    x -= width
    boxes.unshift({ text: tags[i], x, y: LABEL_ROW.y + (LABEL_ROW.height - TAG.height) / 2, width, height: TAG.height })
    x -= TAG.gap
  }
  const labelWidth = (tags.length ? x : right) - CARD_PADDING
  return {
    label: { text: fitMonoText(label, LABEL_FONT, labelWidth), x: CARD_PADDING, y: LABEL_ROW.y, width: labelWidth },
    tags: boxes,
  }
}
