import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus } from 'lucide-react'
import { LAYERS } from '@/lib/entityTypes'
import { ProjectsGrid } from '@/components/Projects/ProjectsGrid'
import { Wordmark } from '@/components/Marketing/Logo'
import { TONE } from '@/components/Marketing/brand'
import { UserMenu } from '@/components/Auth'
import { auth } from '@/auth'
import { ensureFirstProject } from '@/lib/api/onboarding'

export const metadata: Metadata = {
  title: 'Projects',
  robots: { index: false },
}

export const viewport: Viewport = {
  maximumScale: 5,
  userScalable: true,
}

export default async function ProjectsPage() {
  const session = await auth()

  // First run: a user who hasn't been through the guide and has no projects
  // goes straight into a new first project, where the guide opens.
  let firstProjectId: string | null = null
  if (session?.user?.id) {
    try {
      firstProjectId = await ensureFirstProject(session.user.id)
    } catch (error) {
      console.error('Failed to create first project:', error)
    }
  }
  if (firstProjectId) redirect(`/projects/${firstProjectId}`)

  return (
    <div className="page-scroll site-root min-h-dvh bg-paper text-ink">
      <header className="border-b border-rule bg-paper/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Wordmark href="/projects" />
          <div className="flex items-center gap-3">
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium whitespace-nowrap text-paper transition-colors hover:bg-ink/85"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Project
            </Link>
            <UserMenu user={session?.user ?? null} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="mb-4 font-display text-3xl font-medium">Your projects</h1>
          <ProjectsGrid />
        </div>

        <section className="rounded-xl border border-rule bg-white/60 p-6">
          <h2 className="mb-4 text-sm font-medium text-ink-soft">The four layers</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {LAYERS.map(layer => (
              <div key={layer.id} className="flex gap-3">
                <span className={`mt-1 h-full w-1 shrink-0 rounded-full ${TONE[layer.tone].bg}`} aria-hidden="true" />
                <div>
                  <h3 className="font-medium text-ink">
                    <span className={`mr-1.5 font-mono text-xs ${TONE[layer.tone].text}`}>{String(layer.id).padStart(2, '0')}</span>
                    {layer.name}
                  </h3>
                  <p className="mt-1 text-sm text-ink-soft">{layer.blurb}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
