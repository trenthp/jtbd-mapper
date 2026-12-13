import type { LayerDef } from '@/lib/entityTypes'

type Tone = LayerDef['tone']

/** Marketing colours for each layer tone. Hex values mirror the --color-l1..l4
 *  tokens in globals.css (SVG needs literal values); class names are spelled
 *  out so Tailwind can see them. */
export const TONE: Record<Tone, {
  hex: string
  /** light sticky fill */
  sticky: string
  text: string
  bg: string
  soft: string
  ring: string
}> = {
  orange: { hex: '#ff6b1a', sticky: '#ffe1d1', text: 'text-l1', bg: 'bg-l1', soft: 'bg-l1/10', ring: 'ring-l1/25' },
  purple: { hex: '#9466ff', sticky: '#ebe3ff', text: 'text-l2', bg: 'bg-l2', soft: 'bg-l2/10', ring: 'ring-l2/25' },
  green:  { hex: '#17a85a', sticky: '#d6f2e2', text: 'text-l3', bg: 'bg-l3', soft: 'bg-l3/10', ring: 'ring-l3/25' },
  blue:   { hex: '#2450e6', sticky: '#dde5fc', text: 'text-l4', bg: 'bg-l4', soft: 'bg-l4/10', ring: 'ring-l4/25' },
}

export const FLAG_HEX = '#d9961a'

export const INK = '#16161d'
export const PAPER = '#f7f4ee'

export const SIGN_IN_HREF = '/signin'
