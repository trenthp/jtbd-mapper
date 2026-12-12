import { LAYERS, STICKY } from '@/lib/entityTypes'
import { FLAG_HEX, TONE } from './brand'

// Small illustrations for the three "how it works" steps.

const [L1, L2, L3] = LAYERS.map(l => TONE[l.tone])
const INK = '#16161d'

function Note({ x, y, fill, stroke, rotate = 0, w = 56, h = 38 }: {
  x: number; y: number; fill: string; stroke: string; rotate?: number; w?: number; h?: number
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate} ${w / 2} ${h / 2})`}>
      <rect x={1.5} y={2.5} width={w} height={h} rx={4} fill={INK} fillOpacity={0.07} />
      <rect width={w} height={h} rx={4} fill={fill} stroke={stroke} strokeOpacity={0.45} />
      <rect x={7} y={8} width={w * 0.5} height={4} rx={2} fill={stroke} fillOpacity={0.75} />
      <rect x={7} y={18} width={w - 14} height={3} rx={1.5} fill={INK} fillOpacity={0.16} />
      <rect x={7} y={25} width={w * 0.55} height={3} rx={1.5} fill={INK} fillOpacity={0.16} />
    </g>
  )
}

export function StepArt({ step }: { step: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 240 120" className="h-auto w-full" aria-hidden="true">
      {step === 1 && (
        <>
          <Note x={26} y={30} fill={STICKY.fill} stroke="#ca8a04" rotate={-4} />
          <Note x={92} y={44} fill={L1.sticky} stroke={L1.hex} rotate={2} />
          <Note x={158} y={26} fill={L1.sticky} stroke={L1.hex} rotate={-1.5} />
          <g transform="translate(140 78)">
            <circle r={11} fill={INK} />
            <path d="M-4.5 0 H4.5 M0 -4.5 V4.5" stroke="#f7f4ee" strokeWidth={1.8} strokeLinecap="round" />
          </g>
        </>
      )}
      {step === 2 && (
        <>
          <rect x={6} y={6} width={228} height={46} rx={8} fill={L1.hex} fillOpacity={0.09} stroke={L1.hex} strokeOpacity={0.3} />
          <rect x={6} y={68} width={228} height={46} rx={8} fill={L2.hex} fillOpacity={0.09} stroke={L2.hex} strokeOpacity={0.3} />
          <Note x={30} y={10} fill={L1.sticky} stroke={L1.hex} />
          <Note x={150} y={10} fill={L1.sticky} stroke={L1.hex} />
          <Note x={92} y={72} fill={L2.sticky} stroke={L2.hex} />
          <path d="M58 48 C 58 64, 120 56, 120 72" stroke={INK} strokeOpacity={0.6} strokeWidth={1.4} fill="none" />
          <path d="M178 48 C 178 64, 120 56, 120 72" stroke={INK} strokeOpacity={0.6} strokeWidth={1.4} fill="none" />
          <circle cx={58} cy={48} r={2.5} fill={INK} />
          <circle cx={178} cy={48} r={2.5} fill={INK} />
          <circle cx={120} cy={72} r={2.5} fill={INK} />
        </>
      )}
      {step === 3 && (
        <>
          <Note x={12} y={40} fill={L1.sticky} stroke={L1.hex} w={54} />
          <g transform="translate(58 36)">
            <circle r={8} fill={INK} />
            <path d="M-3 3 L2.5 -2.5 M1 -4 L4 -1" stroke="#f7f4ee" strokeWidth={1.5} strokeLinecap="round" />
          </g>
          <path d="M66 59 C 84 59, 84 34, 100 34" stroke={INK} strokeOpacity={0.5} strokeWidth={1.3} fill="none" />
          <path d="M66 59 C 84 59, 84 86, 100 86" stroke={INK} strokeOpacity={0.5} strokeWidth={1.3} fill="none" />
          <Note x={100} y={15} fill={L2.sticky} stroke={L2.hex} w={54} />
          <Note x={100} y={67} fill={L2.sticky} stroke={L2.hex} w={54} />
          <path d="M154 34 C 166 34, 166 60, 178 60" stroke={INK} strokeOpacity={0.5} strokeWidth={1.3} fill="none" />
          <Note x={178} y={41} fill={L3.sticky} stroke={L3.hex} w={52} />
          {[[96, 11, 62], [96, 63, 62], [174, 37, 60]].map(([x, y, w]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={w} height={46} rx={7} fill="none" stroke={FLAG_HEX} strokeWidth={1.6} strokeDasharray="4 3" />
          ))}
        </>
      )}
    </svg>
  )
}
