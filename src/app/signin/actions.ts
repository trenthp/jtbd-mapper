'use server'

import { redirect } from 'next/navigation'
import { AuthError } from 'next-auth'
import { signIn } from '@/auth'
import { safeCallbackUrl } from './callbackUrl'

function signInError(type: string, callbackUrl: string): never {
  redirect(`/signin?${new URLSearchParams({ error: type, callbackUrl })}`)
}

export async function signInWithGoogle(formData: FormData) {
  const callbackUrl = safeCallbackUrl(formData.get('callbackUrl'))
  try {
    // Throws Next's redirect to Google on success; that must propagate.
    await signIn('google', { redirectTo: callbackUrl })
  } catch (error) {
    if (error instanceof AuthError) signInError(error.type, callbackUrl)
    throw error
  }
}

export async function signInWithEmail(formData: FormData) {
  const callbackUrl = safeCallbackUrl(formData.get('callbackUrl'))
  const email = String(formData.get('email') ?? '').trim()
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) signInError('InvalidEmail', callbackUrl)

  try {
    // redirect: false so we can show our own "check your email" screen
    // with the address in it, rather than Auth.js's verify-request redirect.
    await signIn('resend', { email, redirectTo: callbackUrl, redirect: false })
  } catch (error) {
    console.error('Magic link sign-in failed:', error)
    signInError(error instanceof AuthError ? error.type : 'EmailSignin', callbackUrl)
  }

  redirect(`/signin/check-email?${new URLSearchParams({ email })}`)
}
