import { ImageResponse } from 'next/og'
import { LAYERS_TOP_DOWN, stackLabel } from '@/lib/entityTypes'
import { INK, PAPER, SITE_TAGLINE, TONE, layerNo } from '@/components/Marketing/brand'

const HEADLINE = 'Protect the foundation. Decide everything above it.'

export const alt = `Throughline: ${HEADLINE}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const LABELS = LAYERS_TOP_DOWN.map(l => `${layerNo(l.id)} ${stackLabel(l)}`)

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
  const [black, bold] = await Promise.all([
    archivo(900, `Throughline${HEADLINE}`),
    archivo(700, `${LABELS.join('')}${SITE_TAGLINE}.0123456789`),
  ])
  const fonts = [
    ...(black ? [{ name: 'Archivo', data: black, weight: 900 as const, style: 'normal' as const }] : []),
    ...(bold ? [{ name: 'Archivo', data: bold, weight: 700 as const, style: 'normal' as const }] : []),
  ]

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '64px 80px',
          background: PAPER,
          color: INK,
          fontFamily: 'Archivo',
          borderBottom: `16px solid ${INK}`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 620 }}>
          <div style={{ fontSize: 40, fontWeight: 900, letterSpacing: -1.5 }}>Throughline</div>
          <div style={{ marginTop: 36, fontSize: 76, lineHeight: 0.98, letterSpacing: -2.5, fontWeight: 900 }}>
            {HEADLINE}
          </div>
          <div style={{ marginTop: 36, fontSize: 26, fontWeight: 700, color: '#3a3a3a' }}>{`${SITE_TAGLINE}.`}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', width: 330, border: `4px solid ${INK}` }}>
          {LAYERS_TOP_DOWN.map((l, i) => (
            <div
              key={l.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                height: 96,
                padding: '0 22px',
                background: TONE[l.tone].hex,
                color: TONE[l.tone].onHex,
                borderTop: i === 0 ? 'none' : `4px solid ${INK}`,
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              <span style={{ width: 54 }}>{layerNo(l.id)}</span>
              {stackLabel(l)}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
