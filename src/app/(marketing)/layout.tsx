import type { Viewport } from 'next'
import { SiteFooter, SiteNav } from '@/components/Marketing/SiteChrome'

// Public, static pages: landing, privacy, terms. No session reads here.

export const viewport: Viewport = {
  maximumScale: 5,
  userScalable: true,
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-scroll site-root flex min-h-dvh flex-col overflow-x-clip bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:border-2 focus:border-ink focus:bg-flag focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink"
      >
        Skip to content
      </a>
      <SiteNav />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  )
}
