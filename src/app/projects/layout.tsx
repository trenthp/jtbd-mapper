import { redirect } from 'next/navigation'
import { auth } from '@/auth'

// Everything under /projects belongs to the signed-in user. Middleware already
// redirects signed-out visitors (with the exact callbackUrl); this is the
// server-side check that doesn't depend on it. auth() reads request cookies,
// so these routes always render dynamically.
export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/signin?callbackUrl=%2Fprojects')
  return children
}
