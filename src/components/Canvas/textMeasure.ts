import Konva from 'konva'
import { useSyncExternalStore } from 'react'
import {
  setLineCounter, setCardFontFamilies, cardFontFamily, TITLE_FONT, BODY_FONT, LABEL_FONT, TAG_FONT,
  type LineCounter, type FontRole,
} from '@/lib/canvas/cardLayout'

// Card fonts on the canvas.
//
// The brand fonts (Archivo, JetBrains Mono) are loaded by next/font, which
// registers them under generated family names and exposes those through CSS
// variables on <html> (app/layout.tsx). Konva draws with ctx.font and needs
// real family names, so the variables are resolved here once and handed to
// cardLayout (setCardFontFamilies), which Konva text, the line measurer and
// the inline editor all read. Without the variables (tests, a page outside
// the root layout) the stacks fall back to 'Archivo' / 'JetBrains Mono' and
// then the generic families.

const FONT_VARS: Record<FontRole, { variable: string; generic: string }> = {
  sans: { variable: '--font-archivo', generic: 'ui-sans-serif, system-ui, sans-serif' },
  mono: { variable: '--font-jetbrains-mono', generic: 'ui-monospace, monospace' },
}

function resolveFamilies(): Partial<Record<FontRole, string>> {
  const style = getComputedStyle(document.documentElement)
  const out: Partial<Record<FontRole, string>> = {}
  for (const role of Object.keys(FONT_VARS) as FontRole[]) {
    const value = style.getPropertyValue(FONT_VARS[role].variable).trim()
    if (value) out[role] = `${value}, ${FONT_VARS[role].generic}`
  }
  return out
}

/**
 * Counts wrapped lines with a detached Konva.Text configured exactly like the
 * card's text nodes, so card heights (and everything geometry derives from
 * them) match what Konva draws. cardLayout caches the results.
 */
let probe: Konva.Text | null = null

const konvaLineCounter: LineCounter = (text, font, width) => {
  probe ??= new Konva.Text({ wrap: 'word', padding: 0 })
  probe.setAttrs({
    text,
    width,
    fontFamily: cardFontFamily(font.family),
    fontSize: font.size,
    lineHeight: font.lineHeight,
    fontStyle: font.bold ? 'bold' : 'normal',
  })
  return probe.textArr.length
}

// ---- font readiness ----
// Bumped once if the card fonts finish loading after cards were first laid
// out; the canvas keys its layers on it so every card re-measures and redraws.

let fontsVersion = 0
const listeners = new Set<() => void>()

function bumpFontsVersion() {
  fontsVersion++
  listeners.forEach(l => l())
}

/** Changes when the card fonts finish loading; key canvas content on it. */
export function useCardFontsVersion(): number {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    () => fontsVersion,
    () => 0,
  )
}

/** CSS font shorthands for every face the card draws with. */
function cardFaces(): string[] {
  const sans = cardFontFamily('sans')
  const mono = cardFontFamily('mono')
  return [
    `bold ${TITLE_FONT.size}px ${sans}`,
    `${BODY_FONT.size}px ${sans}`,
    `${LABEL_FONT.weight} ${LABEL_FONT.size}px ${mono}`,
    `${TAG_FONT.weight} ${TAG_FONT.size}px ${mono}`,
  ]
}

function watchFontLoading(families: Partial<Record<FontRole, string>>) {
  const fonts = document.fonts
  if (!fonts?.load) return
  const faces = cardFaces()
  let pending: boolean
  try {
    pending = !faces.every(f => fonts.check(f))
  } catch {
    return
  }
  if (!pending) return
  Promise.all(faces.map(f => fonts.load(f)))
    .then(() => {
      setCardFontFamilies(families) // clears cached line counts
      bumpFontsVersion()
    })
    .catch(() => {})
}

let installed = false

/** Switch card layout to the brand fonts and Konva measurement (browser only). */
export function installKonvaTextMeasure(): void {
  if (installed || typeof document === 'undefined') return
  installed = true
  const families = resolveFamilies()
  setCardFontFamilies(families)
  setLineCounter(konvaLineCounter)
  watchFontLoading(families)
}
