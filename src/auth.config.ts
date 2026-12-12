// Edge-safe half of the Auth.js config. src/middleware.ts runs on the Edge
// runtime (Next 15) and cannot load Prisma, so it builds its own NextAuth
// instance from this object alone. That only works because sessions are JWTs:
// the middleware can verify the cookie without touching the database.
// Providers and the Prisma adapter are added in src/auth.ts.
import type { NextAuthConfig } from 'next-auth'

export const authConfig = {
  pages: {
    signIn: '/signin',
    // Auth.js appends its own query (?error=...) to these.
    error: '/signin',
    verifyRequest: '/signin/check-email',
  },
  session: { strategy: 'jwt' },
  providers: [],
  callbacks: {
    // token.sub is the database user id (set by Auth.js at sign-in).
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub
      return session
    },
  },
} satisfies NextAuthConfig
