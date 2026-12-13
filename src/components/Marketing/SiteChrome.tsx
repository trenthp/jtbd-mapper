import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { LogoMark, Wordmark } from './Logo'
import { SIGN_IN_HREF, SITE_TAGLINE } from './brand'
import { NAV } from './copy'

/** Ink slab button with an arrow. `tone="paper"` for use on an ink ground. */
export function PrimaryButton({ href, children, className = '', tone = 'ink' }: {
  href: string
  children: React.ReactNode
  className?: string
  tone?: 'ink' | 'paper'
}) {
  const colours = tone === 'ink'
    ? 'btn-primary'
    : 'border-paper bg-paper text-ink hover:bg-ink hover:text-paper focus-visible:outline-paper'
  return (
    <Link href={href} className={`btn group h-11 px-4 text-sm ${colours} ${className}`}>
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink bg-paper">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="Main">
        <Wordmark />
        <div className="flex items-center gap-1 sm:gap-3">
          {/* Absolute, so it works from the legal pages too. Hidden where the nav has no room. */}
          <Link
            href="/#how-it-works"
            className="hidden px-3 py-2 text-sm font-bold whitespace-nowrap text-ink underline-offset-4 hover:underline md:inline"
          >
            {NAV.howItWorks}
          </Link>
          <Link
            href={SIGN_IN_HREF}
            className="px-1.5 py-2 text-sm font-bold whitespace-nowrap text-ink underline-offset-4 hover:underline sm:px-3"
          >
            Sign in
          </Link>
          {/* No arrow here: the nav has to fit at 360px wide. */}
          <Link href={SIGN_IN_HREF} className="btn btn-primary h-11 px-3 text-sm sm:px-4">
            <span>Get started<span className="hidden sm:inline"> free</span></span>
          </Link>
        </div>
      </nav>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <LogoMark className="h-6 w-6 shrink-0" />
          <p className="text-sm text-ink-soft">
            <span className="font-black tracking-[-0.02em] text-ink">Throughline</span>
            <span className="mx-2 text-ink-faint" aria-hidden="true">/</span>
            {SITE_TAGLINE}.
          </p>
        </div>
        <div className="flex items-center gap-5 text-sm font-medium text-ink">
          <Link href="/privacy" className="underline-offset-4 hover:underline">Privacy</Link>
          <Link href="/terms" className="underline-offset-4 hover:underline">Terms</Link>
          <span className="mono-label text-ink-faint">© {new Date().getFullYear()} Throughline</span>
        </div>
      </div>
    </footer>
  )
}
