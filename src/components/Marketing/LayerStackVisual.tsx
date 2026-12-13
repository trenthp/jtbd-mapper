import { LAYERS, stackLabel } from '@/lib/entityTypes'
import { FLAG_HEX, INK, TONE, layerNo } from './brand'

// Four planes in an isometric stack: the foundation (layer 1) at the bottom,
// the interface (layer 4) on top. A few cards sit on each plane and
// connection threads run up through them. Everything is projected here so
// the threads meet the cards exactly; the motion is pure CSS (see .tl-stack
// in globals.css) and stops under prefers-reduced-motion.

const W = 240 // plane width, plane units
const D = 156 // plane depth
const GAP = 84 // vertical distance between planes, px
const OX = 168
const OY = 266
const KX = 0.86 // cos 30°
const KY = 0.48 // a touch flatter than sin 30°

/** Height above the bottom plane: layer index 0 (the foundation) is lowest. */
const zOf = (layerIdx: number) => layerIdx * GAP

function project(x: number, y: number, layerIdx: number) {
  return { x: OX + KX * (x - y), y: OY + KY * (x + y) - zOf(layerIdx) }
}

const planeMatrix = (layerIdx: number) => `matrix(${KX} ${KY} ${-KX} ${KY} ${OX} ${OY - zOf(layerIdx)})`

interface Card { id: string; layer: number; x: number; y: number; w?: number; h?: number; screen?: boolean }

const CARDS: Card[] = [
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

const byId = Object.fromEntries(CARDS.map(c => [c.id, c]))
const size = (c: Card) => ({ w: c.w ?? 46, h: c.h ?? 32 })

/** [lower card, upper card, pulse delay in s — only on the highlighted need → screen thread] */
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
  const c = byId[id]
  const { w, h } = size(c)
  return project(c.x + w / 2, c.y + h / 2, c.layer)
}

const ns = { vectorEffect: 'non-scaling-stroke' as const }

function CardShape({ c, tone }: { c: Card; tone: (typeof TONE)[keyof typeof TONE] }) {
  const { w, h } = size(c)
  if (c.screen) {
    return (
      <g transform={`translate(${c.x} ${c.y})`}>
        <rect width={w} height={h} fill="#fff" stroke={INK} strokeWidth={1.25} {...ns} />
        <rect width={w} height={7} fill={tone.hex} />
        {[0, 1, 2].slice(0, h > 40 ? 3 : 2).map(r => (
          <g key={r} transform={`translate(5 ${13 + r * 12})`}>
            <rect width={6} height={6} fill={INK} fillOpacity={0.85} />
            <rect x={10} y={1.5} width={w * 0.45} height={3} fill={INK} fillOpacity={0.3} />
            <rect x={w - 20} y={0} width={10} height={6} fill={tone.hex} />
          </g>
        ))}
      </g>
    )
  }
  return (
    <g transform={`translate(${c.x} ${c.y})`}>
      <rect
        width={w}
        height={h}
        fill="#fff"
        stroke={INK}
        strokeWidth={1.25}
        className={c.id === 'need' ? 'tl-source' : undefined}
        {...ns}
      />
      <rect width={w} height={6} fill={tone.hex} />
      <rect x={5} y={12} width={w - 10} height={3} fill={INK} fillOpacity={0.3} />
      <rect x={5} y={19} width={w * 0.55} height={3} fill={INK} fillOpacity={0.3} />
    </g>
  )
}

function Plane({ idx }: { idx: number }) {
  const layer = LAYERS[idx]
  const tone = TONE[layer.tone]
  const label = `${layerNo(layer.id)} · ${stackLabel(layer).toUpperCase()}`
  const labelW = label.length * 6.5 + 12
  const flagged = byId.screen
  return (
    <g transform={planeMatrix(idx)}>
      <rect width={W} height={D} fill="none" stroke={tone.hex} strokeWidth={3} {...ns} />
      <rect x={0} y={D - 16} width={labelW} height={16} fill={tone.hex} />
      <text
        x={6}
        y={D - 5}
        fill={tone.onHex}
        fontSize={9}
        letterSpacing={1}
        style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}
      >
        {label}
      </text>
      {idx === flagged.layer && (
        <rect
          className="tl-flag"
          x={flagged.x - 6}
          y={flagged.y - 6}
          width={size(flagged).w + 12}
          height={size(flagged).h + 12}
          fill={FLAG_HEX}
          stroke={INK}
          strokeWidth={1.25}
          {...ns}
        />
      )}
      {CARDS.filter(c => c.layer === idx).map(c => <CardShape key={c.id} c={c} tone={tone} />)}
    </g>
  )
}

function Threads({ upper }: { upper: number }) {
  // Threads from layer `upper - 1` up to layer `upper`.
  const threads = THREADS.filter(([, to]) => byId[to].layer === upper)
  return (
    <g>
      {threads.map(([from, to, pulse]) => {
        const a = centre(from)
        const b = centre(to)
        const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
        const main = pulse !== undefined
        return (
          <g key={`${from}-${to}`}>
            <path d={d} stroke={INK} strokeOpacity={main ? 0.8 : 0.35} strokeWidth={main ? 1.5 : 1.1} fill="none" />
            {main && (
              <path
                className="tl-pulse"
                style={{ animationDelay: `${pulse}s` }}
                d={d}
                pathLength={100}
                stroke={INK}
                strokeWidth={3.5}
                fill="none"
              />
            )}
            <rect x={a.x - 2} y={a.y - 2} width={4} height={4} fill={INK} fillOpacity={main ? 1 : 0.5} />
          </g>
        )
      })}
    </g>
  )
}

export function LayerStackVisual({ className = '' }: { className?: string }) {
  const screen = byId.screen
  const tagAt = project(screen.x + size(screen).w + 8, screen.y - 6, screen.layer)

  return (
    <svg
      viewBox="0 0 400 470"
      className={`tl-stack h-auto w-full overflow-visible ${className}`}
      role="img"
      aria-label={`Four stacked layers, from the foundation at the bottom to the interface at the top: ${LAYERS.map(l => l.name).join(', ')}. Cards on each layer are connected by threads running up through them. A change to a foundation card travels up the thread and flags the screen at the top for review.`}
    >
      {/* Foundation first, so each plane and its cards draw over the threads arriving from below. */}
      {LAYERS.map((layer, idx) => (
        <g key={layer.id}>
          {idx > 0 && <Threads upper={idx} />}
          <Plane idx={idx} />
        </g>
      ))}
      <g className="tl-flag" transform={`translate(${tagAt.x.toFixed(1)} ${tagAt.y.toFixed(1)})`}>
        <rect x={0} y={-11} width={100} height={22} fill={FLAG_HEX} stroke={INK} strokeWidth={1.5} />
        <text x={8} y={3.5} fill={INK} fontSize={9.5} letterSpacing={0.8} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
          NEEDS REVIEW
        </text>
      </g>
    </svg>
  )
}
