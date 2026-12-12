import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { LogoMark, Wordmark } from './Logo'
import { SIGN_IN_HREF } from './brand'

export function PrimaryButton({ href, children, className = '', tone = 'ink' }: {
  href: string
  children: React.ReactNode
  className?: string
  tone?: 'ink' | 'paper'
}) {
  const colours = tone === 'ink'
    ? 'bg-ink text-paper hover:bg-ink/85 focus-visible:outline-ink'
    : 'bg-paper text-ink hover:bg-white focus-visible:outline-paper'
  return (
    <Link
      href={href}
      className={`group inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${colours} ${className}`}
    >
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-paper/80 backdrop-blur-md supports-[backdrop-filter]:bg-paper/70">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="Main">
        <Wordmark />
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href={SIGN_IN_HREF}
            className="rounded-full px-2.5 py-2 text-sm font-medium whitespace-nowrap text-ink-soft sm:px-3 transition-colors hover:text-ink"
          >
            Sign in
          </Link>
          <PrimaryButton href={SIGN_IN_HREF} className="px-3.5 sm:px-4">
            <span>Get started<span className="hidden sm:inline"> free</span></span>
          </PrimaryButton>
        </div>
      </nav>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <LogoMark className="h-6 w-6" />
          <p className="text-sm text-ink-soft">
            <span className="font-display font-semibold text-ink">Throughline</span>
            <span className="mx-2 text-rule" aria-hidden="true">/</span>
            Trace every idea from need to interface.
          </p>
        </div>
        <div className="flex items-center gap-5 text-sm text-ink-soft">
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <span className="text-ink-faint">© {new Date().getFullYear()} Throughline</span>
        </div>
      </div>
    </footer>
  )
}
