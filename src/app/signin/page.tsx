import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth, authProviders } from '@/auth'
import { signInWithEmail, signInWithGoogle } from './actions'
import { safeCallbackUrl } from './callbackUrl'
import { SubmitButton } from './SubmitButton'
import { Wordmark } from './Wordmark'

export const metadata: Metadata = { title: 'Sign in · Throughline' }

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: 'That email is already linked to another sign-in method. Use the method you signed up with.',
  OAuthSignInError: 'Could not start Google sign-in. Please try again.',
  OAuthCallbackError: 'Google sign-in was cancelled or failed. Please try again.',
  AccessDenied: 'Access denied.',
  Verification: 'That sign-in link has expired or was already used. Request a new one.',
  EmailSignInError: 'We couldn’t send the sign-in email. Please try again.',
  EmailSignin: 'We couldn’t send the sign-in email. Please try again.',
  InvalidEmail: 'Enter a valid email address.',
  Configuration: 'Sign-in is not configured correctly on the server.',
}

type SearchParams = Promise<{ callbackUrl?: string | string[]; error?: string | string[] }>

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const callbackUrl = safeCallbackUrl(first(params.callbackUrl))
  const errorCode = first(params.error)

  const session = await auth()
  if (session?.user) redirect(callbackUrl)

  const error = errorCode ? (ERRORS[errorCode] ?? 'Something went wrong signing you in. Please try again.') : null
  const noProviders = !authProviders.google && !authProviders.email

  return (
    <main className="h-dvh overflow-y-auto bg-zinc-50">
      <div className="flex min-h-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <Wordmark />
            <h1 className="mt-6 text-lg font-medium text-zinc-900">Sign in</h1>
            <p className="mt-1 text-sm text-zinc-500">to continue to your projects</p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            {error && (
              <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            {noProviders && (
              <p className="text-sm text-zinc-600">
                No sign-in method is configured. Set <code className="font-mono text-xs">AUTH_GOOGLE_ID</code>/
                <code className="font-mono text-xs">AUTH_GOOGLE_SECRET</code> or{' '}
                <code className="font-mono text-xs">AUTH_RESEND_KEY</code> (see .env.example).
              </p>
            )}

            {authProviders.google && (
              <form action={signInWithGoogle}>
                <input type="hidden" name="callbackUrl" value={callbackUrl} />
                <SubmitButton
                  pendingLabel="Redirecting…"
                  className="flex w-full items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-60"
                >
                  <GoogleIcon />
                  Continue with Google
                </SubmitButton>
              </form>
            )}

            {authProviders.google && authProviders.email && (
              <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-zinc-400">
                <span className="h-px flex-1 bg-zinc-200" />
                or
                <span className="h-px flex-1 bg-zinc-200" />
              </div>
            )}

            {authProviders.email && (
              <form action={signInWithEmail} className="space-y-3">
                <input type="hidden" name="callbackUrl" value={callbackUrl} />
                <label htmlFor="email" className="block text-sm font-medium text-zinc-700">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  className="block w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 sm:text-sm"
                />
                <SubmitButton
                  pendingLabel="Sending…"
                  className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-60"
                >
                  Email me a sign-in link
                </SubmitButton>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-zinc-500">
            By continuing you agree to the{' '}
            <a href="/terms" className="underline underline-offset-2 hover:text-zinc-700">Terms</a> and{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-zinc-700">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </main>
  )
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.27a12 12 0 0 0 0 10.78l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.98 11.98 0 0 0 1.27 6.61l4.01 3.1C6.22 6.86 8.87 4.75 12 4.75Z" />
    </svg>
  )
}
