import { ImageResponse } from 'next/og'
import { LAYERS } from '@/lib/entityTypes'
import { TONE } from '@/components/Marketing/brand'

export const alt = 'Throughline — Trace every idea from need to interface.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  const sheets = [...LAYERS].reverse()
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '72px 88px',
          background: '#f7f4ee',
          color: '#16161d',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 640 }}>
          <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: -1 }}>Throughline</div>
          <div style={{ marginTop: 28, fontSize: 68, lineHeight: 1.05, letterSpacing: -2, fontWeight: 600 }}>
            Trace every idea from need to interface.
          </div>
          <div style={{ display: 'flex', marginTop: 40, gap: 14 }}>
            {LAYERS.map(l => (
              <div
                key={l.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 24,
                  color: '#4b4b57',
                }}
              >
                <div style={{ width: 14, height: 14, borderRadius: 7, background: TONE[l.tone].hex }} />
                {l.short}
              </div>
            ))}
          </div>
        </div>
        <svg width="360" height="360" viewBox="0 0 32 32">
          {sheets.map((l, i) => {
            const y = 23 - i * 5
            return (
              <path
                key={l.id}
                d={`M4 ${y} L16 ${y - 6} L28 ${y} L16 ${y + 6} Z`}
                fill={TONE[l.tone].hex}
                stroke="#f7f4ee"
                strokeWidth="0.6"
                strokeLinejoin="round"
              />
            )
          })}
          <path d="M16 8 V29" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
          <circle cx="16" cy="8" r="1.1" fill="#fff" />
        </svg>
      </div>
    ),
    size,
  )
}
