import { LAYERS } from '@/lib/entityTypes'
import { FLAG_HEX, INK, PAPER, TONE } from './brand'

// Small illustrations for the three "how it works" steps. Each builds up from
// the foundation: layer 1 at the bottom, later layers above it.

const [L1, L2, L3] = LAYERS.map(l => TONE[l.tone].hex)

function Card({ x, y, band, w = 52, h = 30, flagged = false }: {
  x: number; y: number; band: string; w?: number; h?: number; flagged?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {flagged && <rect x={-5} y={-5} width={w + 10} height={h + 10} fill={FLAG_HEX} stroke={INK} strokeWidth={1.5} />}
      <rect width={w} height={h} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <rect width={w} height={6} fill={band} />
      <rect x={6} y={12} width={w - 12} height={3} fill={INK} fillOpacity={0.3} />
      <rect x={6} y={19} width={w * 0.55} height={3} fill={INK} fillOpacity={0.3} />
    </g>
  )
}

/** A layer band: a solid colour rule along its bottom edge. */
function Band({ y, h, colour }: { y: number; h: number; colour: string }) {
  return <rect x={4} y={y + h - 4} width={232} height={4} fill={colour} />
}

const link = { stroke: INK, strokeWidth: 1.5, fill: 'none' }

export function StepArt({ step }: { step: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 240 120" className="h-auto w-full" aria-hidden="true">
      {step === 1 && (
        <>
          <Band y={60} h={56} colour={L1} />
          <Card x={24} y={70} band={L1} />
          <Card x={94} y={70} band={L1} />
          <g transform="translate(176 76)">
            <rect width={22} height={22} fill={INK} />
            <path d="M6 11 H16 M11 6 V16" stroke={PAPER} strokeWidth={2} />
          </g>
        </>
      )}
      {step === 2 && (
        <>
          <Band y={4} h={52} colour={L2} />
          <Band y={60} h={56} colour={L1} />
          <path d="M120 40 V62 H50 V70" {...link} />
          <path d="M120 40 V62 H190 V70" {...link} />
          <Card x={94} y={10} band={L2} />
          <Card x={24} y={70} band={L1} />
          <Card x={164} y={70} band={L1} />
          <rect x={117} y={37} width={6} height={6} fill={INK} />
        </>
      )}
      {step === 3 && (
        <>
          <path d="M46 88 V84 H120 V75" {...link} />
          <path d="M46 88 V84 H186 V75" {...link} />
          <path d="M186 45 V28" {...link} />
          <Card x={20} y={88} h={28} band={L1} />
          <Card x={94} y={45} band={L2} flagged />
          <Card x={160} y={45} band={L2} flagged />
          <Card x={160} y={6} h={22} band={L3} flagged />
          <g transform="translate(64 80)">
            <rect width={16} height={16} fill={INK} />
            <path d="M4.5 11.5 L10.5 5.5 M9 4 L12 7" stroke={PAPER} strokeWidth={1.5} />
          </g>
        </>
      )}
    </svg>
  )
}
