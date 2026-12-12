// Full Auth.js setup (Node runtime only: it loads Prisma). Import `auth`,
// `signIn` and `signOut` from here in server components, route handlers and
// server actions. Middleware uses src/auth.config.ts instead.
import NextAuth from 'next-auth'
import type { Provider } from 'next-auth/providers'
import Google from 'next-auth/providers/google'
import Resend from 'next-auth/providers/resend'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from '@/lib/prisma'
import { authConfig } from '@/auth.config'
import { createSampleProject } from '@/lib/api/sampleProject'

/**
 * Which sign-in methods are configured. A provider whose env vars are missing
 * is left out, so local dev works with whichever one is set up.
 */
export const authProviders = {
  google: !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  email: !!process.env.AUTH_RESEND_KEY,
}

const providers: Provider[] = []

if (authProviders.google) {
  // AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET are read automatically.
  // Google only returns verified addresses, so a Google sign-in may attach to
  // an existing account that first signed in by magic link with that email.
  providers.push(Google({ allowDangerousEmailAccountLinking: true }))
}

if (authProviders.email) {
  // AUTH_RESEND_KEY is read automatically. Resend's shared test sender only
  // delivers to the Resend account owner's own address; set AUTH_EMAIL_FROM to
  // an address on a domain verified in Resend for anything else.
  providers.push(Resend({ from: process.env.AUTH_EMAIL_FROM || 'Throughline <onboarding@resend.dev>' }))
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  events: {
    // New accounts start with a worked example rather than a blank list.
    async createUser({ user }) {
      if (!user.id) return
      try {
        await createSampleProject(user.id)
      } catch (error) {
        console.error('Failed to create sample project:', error)
      }
    },
  },
})
