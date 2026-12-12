import Link from 'next/link'
import { LAYERS } from '@/lib/entityTypes'
import { TONE } from './brand'

/** Four stacked sheets (layer 1 on top) with a single line threaded through
 *  them. Keep in sync with src/app/icon.svg and public/logo.svg. */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  // Draw bottom layer first so layer 1 sits on top.
  const sheets = [...LAYERS].reverse()
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {sheets.map((layer, i) => {
        const y = 23 - i * 5
        return (
          <path
            key={layer.id}
            d={`M4 ${y} L16 ${y - 6} L28 ${y} L16 ${y + 6} Z`}
            fill={TONE[layer.tone].hex}
            stroke="#f7f4ee"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        )
      })}
      <path d="M16 8 V29" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="8" r="2" fill="#fff" />
    </svg>
  )
}

export function Wordmark({ href = '/', className = '' }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-2 text-ink ${className}`} aria-label="Throughline home">
      <LogoMark className="h-7 w-7 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5" />
      <span className="font-display text-[1.35rem] leading-none font-semibold tracking-[-0.01em]">Throughline</span>
    </Link>
  )
}
