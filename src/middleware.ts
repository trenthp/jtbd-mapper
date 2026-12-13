// Route gate. Runs on the Edge runtime, so it uses the adapter-free config
// and only checks the JWT session cookie; route handlers and the /projects
// layout re-check the session on the server.
import NextAuth from 'next-auth'
import { NextResponse } from 'next/server'
import { authConfig } from '@/auth.config'

const { auth } = NextAuth(authConfig)

/** Pages anyone can see. */
const PUBLIC_PATHS = new Set(['/', '/privacy', '/terms'])
/** Path prefixes anyone can see (each also matches its exact path). */
const PUBLIC_PREFIXES = ['/signin', '/api/auth']
/** Next.js metadata routes without a file extension. Inside a route group
 *  such as (marketing) they get a suffix (/opengraph-image-pwu6ef), so these
 *  also match `-…`. Social crawlers fetch them signed out. */
const METADATA_ROUTES = ['/opengraph-image', '/twitter-image', '/icon', '/apple-icon']

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true
  if (PUBLIC_PREFIXES.some(p => pathname === p || pathname.startsWith(`${p}/`))) return true
  return METADATA_ROUTES.some(p => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}-`))
}

export default auth(req => {
  const { pathname, search } = req.nextUrl
  if (isPublic(pathname) || req.auth?.user) return NextResponse.next()

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const signInUrl = new URL('/signin', req.nextUrl.origin)
  signInUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
  return NextResponse.redirect(signInUrl)
})

export const config = {
  // Everything except Next internals and static files (anything with a
  // common asset extension, e.g. /robots.txt, /logo.svg).
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|txt|xml|webmanifest|woff2?)$).*)',
  ],
}
