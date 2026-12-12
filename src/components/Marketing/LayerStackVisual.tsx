import type { CSSProperties } from 'react'
import { LAYERS } from '@/lib/entityTypes'
import { FLAG_HEX, TONE } from './brand'

// Four translucent planes in an isometric stack (layer 1 on top), a few
// stickies on each, and connection threads running down through them.
// Everything is projected here so the threads meet the stickies exactly;
// the motion is pure CSS (see .tl-stack in globals.css) and stops under
// prefers-reduced-motion.

const W = 240 // plane width, plane units
const D = 156 // plane depth
const GAP = 84 // vertical distance between planes, px
const OX = 168
const OY = 266
const KX = 0.86 // cos 30°
const KY = 0.48 // a touch flatter than sin 30°

const zOf = (layerIdx: number) => (LAYERS.length - 1 - layerIdx) * GAP

function project(x: number, y: number, layerIdx: number) {
  return { x: OX + KX * (x - y), y: OY + KY * (x + y) - zOf(layerIdx) }
}

const planeMatrix = (layerIdx: number) => `matrix(${KX} ${KY} ${-KX} ${KY} ${OX} ${OY - zOf(layerIdx)})`

interface Sticky { id: string; layer: number; x: number; y: number; w?: number; h?: number; screen?: boolean }

const STICKIES: Sticky[] = [
  { id: 'need', layer: 0, x: 28, y: 44 },
  { id: 'objective', layer: 0, x: 150, y: 36 },
  { id: 'constraint', layer: 0, x: 96, y: 98 },
  { id: 'specA', layer: 1, x: 50, y: 62 },
  { id: 'specB', layer: 1, x: 160, y: 96 },
  { id: 'content', layer: 1, x: 22, y: 104 },
  { id: 'flow', layer: 2, x: 78, y: 58 },
  { id: 'ia', layer: 2, x: 168, y: 44 },
  { id: 'story', layer: 2, x: 116, y: 102 },
  { id: 'screen', layer: 3, x: 64, y: 78, w: 72, h: 52, screen: true },
  { id: 'component', layer: 3, x: 172, y: 94, w: 48, h: 36, screen: true },
  { id: 'nav', layer: 3, x: 12, y: 96 },
]

const byId = Object.fromEntries(STICKIES.map(s => [s.id, s]))
const size = (s: Sticky) => ({ w: s.w ?? 46, h: s.h ?? 32 })

/** [from, to, pulse delay in s — only on the highlighted need → screen thread] */
const THREADS: [string, string, number?][] = [
  ['need', 'specA', 0.3],
  ['objective', 'specA'],
  ['objective', 'specB'],
  ['specA', 'flow', 1.3],
  ['specB', 'ia'],
  ['content', 'story'],
  ['flow', 'screen', 2.3],
  ['ia', 'component'],
  ['story', 'screen'],
]

function centre(id: string) {
  const s = byId[id]
  const { w, h } = size(s)
  return project(s.x + w / 2, s.y + h / 2, s.layer)
}

function StickyShape({ s, tone }: { s: Sticky; tone: (typeof TONE)[keyof typeof TONE] }) {
  const { w, h } = size(s)
  const ns = { vectorEffect: 'non-scaling-stroke' as const }
  if (s.screen) {
    return (
      <g transform={`translate(${s.x} ${s.y})`}>
        <rect x={2} y={2.5} width={w} height={h} rx={4} fill="#16161d" fillOpacity={0.08} />
        <rect width={w} height={h} rx={4} fill="#fff" stroke={tone.hex} strokeOpacity={0.7} {...ns} />
        <rect width={w} height={7} rx={3} fill={tone.hex} fillOpacity={0.85} />
        {[0, 1, 2].slice(0, h > 40 ? 3 : 2).map(r => (
          <g key={r} transform={`translate(5 ${13 + r * 12})`}>
            <circle cx={3} cy={3} r={3} fill={tone.sticky} />
            <rect x={9} y={1.5} width={w * 0.45} height={3} rx={1.5} fill="#16161d" fillOpacity={0.22} />
            <rect x={w - 18} y={0} width={8} height={6} rx={3} fill={tone.hex} fillOpacity={0.55} />
          </g>
        ))}
      </g>
    )
  }
  return (
    <g transform={`translate(${s.x} ${s.y})`}>
      <rect x={2} y={2.5} width={w} height={h} rx={3} fill="#16161d" fillOpacity={0.08} />
      <rect
        width={w}
        height={h}
        rx={3}
        fill={tone.sticky}
        stroke={tone.hex}
        strokeOpacity={0.5}
        className={s.id === 'need' ? 'tl-source' : undefined}
        {...ns}
      />
      <rect x={6} y={7} width={w * 0.55} height={3.5} rx={1.5} fill={tone.hex} fillOpacity={0.7} />
      <rect x={6} y={15} width={w - 12} height={2.5} rx={1.25} fill="#16161d" fillOpacity={0.18} />
      <rect x={6} y={21} width={w * 0.6} height={2.5} rx={1.25} fill="#16161d" fillOpacity={0.18} />
    </g>
  )
}

function Plane({ idx }: { idx: number }) {
  const layer = LAYERS[idx]
  const tone = TONE[layer.tone]
  return (
    <g transform={planeMatrix(idx)}>
      <rect
        className="tl-plane-fill"
        style={{ animationDelay: `${idx}s` } as CSSProperties}
        width={W}
        height={D}
        rx={12}
        fill={tone.hex}
        fillOpacity={0.1}
        stroke={tone.hex}
        strokeOpacity={0.55}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={14}
        y={D - 9}
        fill={tone.hex}
        fontSize={9.5}
        letterSpacing={1.2}
        style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}
      >
        {String(layer.id).padStart(2, '0')} · {layer.name.toUpperCase()}
      </text>
      {STICKIES.filter(s => s.layer === idx).map(s => <StickyShape key={s.id} s={s} tone={tone} />)}
      {idx === LAYERS.length - 1 && (
        <rect
          className="tl-flag"
          x={byId.screen.x - 6}
          y={byId.screen.y - 6}
          width={size(byId.screen).w + 12}
          height={size(byId.screen).h + 12}
          rx={7}
          fill="none"
          stroke={FLAG_HEX}
          strokeWidth={1.75}
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </g>
  )
}

function Threads({ upper }: { upper: number }) {
  // Threads from layer `upper` down to layer `upper + 1`.
  const threads = THREADS.filter(([from]) => byId[from].layer === upper)
  return (
    <g>
      {threads.map(([from, to, pulse]) => {
        const a = centre(from)
        const b = centre(to)
        const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
        return (
          <g key={`${from}-${to}`}>
            <path d={d} stroke="#16161d" strokeOpacity={pulse !== undefined ? 0.55 : 0.28} strokeWidth={1.1} fill="none" />
            {pulse !== undefined && (
              <path
                className="tl-pulse"
                style={{ animationDelay: `${pulse}s` }}
                d={d}
                pathLength={100}
                stroke={FLAG_HEX}
                strokeWidth={2.5}
                strokeLinecap="round"
                fill="none"
              />
            )}
            <circle cx={b.x} cy={b.y} r={2.2} fill="#16161d" fillOpacity={pulse !== undefined ? 0.75 : 0.4} />
          </g>
        )
      })}
    </g>
  )
}

export function LayerStackVisual({ className = '' }: { className?: string }) {
  const screen = byId.screen
  const tagAt = project(screen.x + size(screen).w + 8, screen.y - 6, screen.layer)
  const order = LAYERS.map((_, i) => i).reverse() // draw bottom plane first

  return (
    <svg
      viewBox="0 0 400 470"
      className={`tl-stack h-auto w-full overflow-visible ${className}`}
      role="img"
      aria-label={`Four stacked, translucent layers — ${LAYERS.map(l => l.name).join(', ')} — with stickies on each and connection lines threading down through them. A change at the top travels down the thread and flags the screen at the bottom for review.`}
    >
      {order.map(idx => (
        <g key={idx}>
          {idx < LAYERS.length - 1 && <Threads upper={idx} />}
          <Plane idx={idx} />
        </g>
      ))}
      <g className="tl-flag" transform={`translate(${tagAt.x.toFixed(1)} ${tagAt.y.toFixed(1)})`}>
        <rect x={0} y={-11} width={104} height={22} rx={11} fill="#16161d" />
        <circle cx={12} cy={0} r={3.5} fill={FLAG_HEX} />
        <text x={21} y={4} fill="#f7f4ee" fontSize={10.5} style={{ fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
          Needs review
        </text>
      </g>
    </svg>
  )
}
