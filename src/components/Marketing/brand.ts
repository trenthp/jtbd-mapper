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
  blue:   { hex: '#2f6bd8', sticky: '#dfe8fa', text: 'text-l1', bg: 'bg-l1', soft: 'bg-l1/10', ring: 'ring-l1/25' },
  green:  { hex: '#17936a', sticky: '#d9f0e5', text: 'text-l2', bg: 'bg-l2', soft: 'bg-l2/10', ring: 'ring-l2/25' },
  purple: { hex: '#7a4fd6', sticky: '#e9e0fa', text: 'text-l3', bg: 'bg-l3', soft: 'bg-l3/10', ring: 'ring-l3/25' },
  orange: { hex: '#e2702a', sticky: '#fce5d4', text: 'text-l4', bg: 'bg-l4', soft: 'bg-l4/10', ring: 'ring-l4/25' },
}

export const FLAG_HEX = '#d9961a'

export const SIGN_IN_HREF = '/signin'
