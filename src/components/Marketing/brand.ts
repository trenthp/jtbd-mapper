import { LAYERS, type LayerDef } from '@/lib/entityTypes'

type Tone = LayerDef['tone']

// Brand colours as literal values, for SVG and the Open Graph image, which
// can't read CSS variables. They mirror the tokens in globals.css.
export const INK = '#0b0b0b'
export const PAPER = '#f1efea'
export const WHITE = '#ffffff'
/** Review flag: flat yellow, always with ink text or an ink edge. Kept well
 *  apart from the foundation orange. */
export const FLAG_HEX = '#ffd400'

const toneHex = (tone: Tone) => LAYERS.find(l => l.tone === tone)!.color

/** Layer colours by tone (`hex` comes from LAYERS in lib/entityTypes). `hex`/`bg` is the
 *  solid block; `onHex`/`fg` is the text colour that reads on it. Class names
 *  are spelled out so Tailwind can see them. */
export const TONE: Record<Tone, { hex: string; onHex: string; bg: string; fg: string }> = {
  orange: { hex: toneHex('orange'), onHex: INK, bg: 'bg-l1', fg: 'text-ink' },
  purple: { hex: toneHex('purple'), onHex: INK, bg: 'bg-l2', fg: 'text-ink' },
  green:  { hex: toneHex('green'), onHex: INK, bg: 'bg-l3', fg: 'text-ink' },
  blue:   { hex: toneHex('blue'), onHex: WHITE, bg: 'bg-l4', fg: 'text-white' },
}

/** "01" … "04" */
export const layerNo = (id: number) => String(id).padStart(2, '0')

export const SITE_TAGLINE = 'Plan products from the foundation up'

export const SIGN_IN_HREF = '/signin'
