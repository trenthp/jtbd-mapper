import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '@/components/Marketing/Logo'

export const metadata: Metadata = { title: 'Check your email' }

type SearchParams = Promise<{ email?: string | string[] }>

export default async function CheckEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).email
  const email = Array.isArray(raw) ? raw[0] : raw

  return (
    <main className="site-root h-dvh overflow-y-auto bg-paper text-ink">
      <div className="flex min-h-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <Wordmark />

          <div className="mt-8 border-2 border-ink bg-white p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center border-2 border-ink bg-flag text-ink">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
                <rect x="3" y="5" width="18" height="14" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </div>
            <h1 className="font-display text-3xl leading-[0.98] font-black tracking-[-0.03em] text-ink">Check your email</h1>
            <p className="mt-2 text-sm text-ink-soft">
              We sent a sign-in link to{' '}
              {email ? <span className="font-medium break-all text-ink">{email}</span> : 'your inbox'}.
              The link expires in 24 hours.
            </p>
            <p className="mt-4 text-xs text-ink-soft">
              Didn’t get it? Check your spam folder, or{' '}
              <Link href="/signin" className="font-bold text-ink underline underline-offset-2 hover:decoration-2">
                try again
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
