import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus } from 'lucide-react'
import { FOUNDATION_LAYER_ID, LAYERS_TOP_DOWN } from '@/lib/entityTypes'
import { ProjectsGrid } from '@/components/Projects/ProjectsGrid'
import { Wordmark } from '@/components/Marketing/Logo'
import { TONE, layerNo } from '@/components/Marketing/brand'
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
      <header className="border-b-2 border-ink bg-paper">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Wordmark href="/projects" />
          <div className="flex items-center gap-3">
            <Link href="/projects/new" className="btn btn-primary h-11 px-3 text-sm sm:px-4">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New project
            </Link>
            <UserMenu user={session?.user ?? null} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="mb-8 font-display text-5xl leading-[0.98] font-black tracking-[-0.03em]">Your projects</h1>
        <ProjectsGrid />

        <section className="mt-14 border-t-[3px] border-ink pt-8">
          <h2 className="mono-label text-ink-soft">The four layers</h2>
          <p className="mt-2 max-w-2xl text-ink-soft">
            The foundation holds what must stay true. Every layer above it is a decision that traces back down.
          </p>
          <ol className="mt-5 max-w-3xl border-2 border-ink bg-white" aria-label="The four layers, top to bottom">
            {LAYERS_TOP_DOWN.map(layer => (
              <li key={layer.id} className="flex border-ink not-last:border-b-2">
                <span
                  className={`flex w-12 shrink-0 items-start justify-center border-r-2 border-ink pt-3 font-mono text-xs font-medium ${TONE[layer.tone].bg} ${TONE[layer.tone].fg}`}
                >
                  {layerNo(layer.id)}
                </span>
                <div className="min-w-0 px-4 py-3">
                  <h3 className="font-bold text-ink">
                    {layer.name}
                    {layer.id === FOUNDATION_LAYER_ID && <span className="mono-label ml-2 text-ink-soft">Foundation</span>}
                  </h3>
                  <p className="mt-0.5 text-sm text-ink-soft">{layer.blurb}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  )
}
