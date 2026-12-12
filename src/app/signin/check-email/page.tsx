import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '../Wordmark'

export const metadata: Metadata = { title: 'Check your email · Throughline' }

type SearchParams = Promise<{ email?: string | string[] }>

export default async function CheckEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).email
  const email = Array.isArray(raw) ? raw[0] : raw

  return (
    <main className="h-dvh overflow-y-auto bg-zinc-50">
      <div className="flex min-h-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm text-center">
          <Wordmark />

          <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-6 w-6">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </div>
            <h1 className="text-lg font-medium text-zinc-900">Check your email</h1>
            <p className="mt-2 text-sm text-zinc-600">
              We sent a sign-in link to{' '}
              {email ? <span className="font-medium break-all text-zinc-900">{email}</span> : 'your inbox'}.
              The link expires in 24 hours.
            </p>
            <p className="mt-4 text-xs text-zinc-500">
              Didn’t get it? Check your spam folder, or{' '}
              <Link href="/signin" className="font-medium text-indigo-600 hover:text-indigo-700">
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
