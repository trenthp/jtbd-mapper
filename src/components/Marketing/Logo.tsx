import Link from 'next/link'
import { LAYERS } from '@/lib/entityTypes'
import { INK, TONE } from './brand'

/** Four stacked sheets with a single line threaded through them: the
 *  foundation (layer 1, orange) at the bottom, layer 4 (blue) on top.
 *  Keep in sync with src/app/icon.svg and public/logo.svg. */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  // LAYERS is foundation-first, so the foundation is drawn first, lowest.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {LAYERS.map((layer, i) => {
        const y = 23 - i * 5
        return (
          <path
            key={layer.id}
            d={`M4 ${y} L16 ${y - 6} L28 ${y} L16 ${y + 6} Z`}
            fill={TONE[layer.tone].hex}
            stroke={INK}
            strokeWidth="1.2"
          />
        )
      })}
      <path d="M16 8 V29" stroke="#fff" strokeWidth="1.6" />
      <rect x="14.25" y="6.25" width="3.5" height="3.5" fill="#fff" stroke={INK} strokeWidth="1" />
    </svg>
  )
}

export function Wordmark({ href = '/', className = '' }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${className}`}
      aria-label="Throughline home"
    >
      <LogoMark className="h-7 w-7 shrink-0" />
      <span className="font-display text-[1.3rem] leading-none font-black tracking-[-0.03em]">Throughline</span>
    </Link>
  )
}
