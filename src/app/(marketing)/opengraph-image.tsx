import { ImageResponse } from 'next/og'
import { LAYERS, LAYERS_TOP_DOWN } from '@/lib/entityTypes'
import { INK, PAPER, SITE_TAGLINE, TONE, layerNo } from '@/components/Marketing/brand'
import { HERO, LAYER_ROLE } from '@/components/Marketing/copy'

// The hero's ruled grid at card size: a meta row, the headline beside the
// tagline, and the layer strip reading up from the foundation. Rules are 2px
// here because previews are shown at well under half this size.

const { lead, foundation, rest } = HERO.headline
const HEADLINE = `${lead} ${foundation} ${rest}`
const KICKER = HERO.kicker.toUpperCase()

export const alt = `Throughline: ${HEADLINE}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const RULE = `2px solid ${INK}`

/** Archivo at one weight, subset to `text`, as a TTF Satori can read. Falls
 *  back to the default font (returns null) if Google Fonts can't be reached. */
async function archivo(weight: 700 | 900, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Archivo:wght@${weight}&text=${encodeURIComponent(text)}`,
    ).then(res => res.text())
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1]
    if (!url) return null
    const res = await fetch(url)
    return res.ok ? await res.arrayBuffer() : null
  } catch {
    return null
  }
}

export default async function OpengraphImage() {
  const boldText = [KICKER, SITE_TAGLINE, '.0123456789', ...LAYERS.map(l => l.name + LAYER_ROLE[l.id])].join('')
  const [black, bold] = await Promise.all([
    archivo(900, `Throughline${HEADLINE}`),
    archivo(700, boldText),
  ])
  const fonts = [
    ...(black ? [{ name: 'Archivo', data: black, weight: 900 as const, style: 'normal' as const }] : []),
    ...(bold ? [{ name: 'Archivo', data: bold, weight: 700 as const, style: 'normal' as const }] : []),
  ]

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', padding: 28, background: PAPER, color: INK, fontFamily: 'Archivo' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', border: RULE }}>
          {/* meta row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64, padding: '0 28px', borderBottom: RULE }}>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: -1 }}>Throughline</div>
            <div style={{ display: 'flex', alignItems: 'center', fontSize: 16, fontWeight: 700, letterSpacing: 2 }}>
              <div style={{ display: 'flex', flexDirection: 'column', marginRight: 12 }}>
                {LAYERS_TOP_DOWN.map(l => <div key={l.id} style={{ width: 22, height: 4, background: TONE[l.tone].hex }} />)}
              </div>
              {KICKER}
            </div>
          </div>

          {/* headline + tagline */}
          <div style={{ flex: 1, display: 'flex' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 28px', fontSize: 74, fontWeight: 900, lineHeight: 0.98, letterSpacing: -3 }}>
              <div>{lead}</div>
              <div style={{ display: 'flex' }}>
                <div style={{ borderBottom: `10px solid ${TONE.orange.hex}`, paddingBottom: 2 }}>{foundation}</div>
              </div>
              <div style={{ marginTop: 6 }}>{rest}</div>
            </div>
          </div>

          {/* layer strip, foundation first */}
          <div style={{ display: 'flex', height: 132, borderTop: RULE }}>
            {LAYERS.map((l, i) => (
              <div
                key={l.id}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  background: TONE[l.tone].hex,
                  color: TONE[l.tone].onHex,
                  borderLeft: i === 0 ? 'none' : RULE,
                  fontWeight: 700,
                }}
              >
                <div style={{ fontSize: 16, letterSpacing: 2 }}>{layerNo(l.id)}</div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: 26, letterSpacing: -0.5 }}>{l.name}</div>
                  <div style={{ fontSize: 18 }}>{LAYER_ROLE[l.id]}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
