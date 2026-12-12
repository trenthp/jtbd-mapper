import Link from 'next/link'
import { ArrowDown, Flag, Layers, Smartphone, Waypoints, type LucideIcon } from 'lucide-react'
import { CONNECTION_TYPES, LAYERS } from '@/lib/entityTypes'
import { LayerStackVisual } from '@/components/Marketing/LayerStackVisual'
import { LayerThread } from '@/components/Marketing/LayerThread'
import { StepArt } from '@/components/Marketing/StepArt'
import { PrimaryButton } from '@/components/Marketing/SiteChrome'
import { SIGN_IN_HREF, TONE } from '@/components/Marketing/brand'

export const dynamic = 'force-static'

const connectionWords = CONNECTION_TYPES.map(t => t.toLowerCase().replace(/_/g, ' '))

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Add stickies',
    body: 'Drop a sticky on any layer and write the idea down. Give it a type later — user job, spec, flow, screen — when it earns one.',
  },
  {
    title: 'Connect across layers',
    body: 'Draw a line from a sticky to one on the layer above or below. Each link says how ideas relate, so every screen can answer “why?”.',
  },
  {
    title: 'See what a change affects',
    body: 'Edit something upstream and everything downstream that depends on it is flagged, ready for you to review and clear.',
  },
]

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Layers,
    title: 'Layers stay visible',
    body: 'Work on one layer while the others sit behind it, faded by distance. Context without the clutter.',
  },
  {
    icon: Waypoints,
    title: 'Cross-layer connections',
    body: `Link ideas between neighbouring layers — ${connectionWords.slice(0, -1).join(', ')} or ${connectionWords.at(-1)}.`,
  },
  {
    icon: Flag,
    title: 'Change impact review',
    body: 'Changes ripple down the thread. Flagged stickies collect in a review queue, so nothing quietly goes stale.',
  },
  {
    icon: Smartphone,
    title: 'Works on mobile',
    body: 'Pan, pinch and edit on your phone. The whole canvas, not a read-only preview.',
  },
]

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs font-medium tracking-[0.14em] text-ink-faint uppercase">{children}</p>
}

export default function LandingPage() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative">
        <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 lg:pt-20 lg:pb-24">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-rule bg-paper/80 px-3 py-1 text-xs font-medium text-ink-soft">
              <span className="flex -space-x-0.5" aria-hidden="true">
                {LAYERS.map(l => (
                  <span key={l.id} className={`h-2 w-2 rounded-full ring-2 ring-paper ${TONE[l.tone].bg}`} />
                ))}
              </span>
              A whiteboard with depth
            </p>
            <h1 className="mt-5 font-display text-[2.7rem] leading-[1.02] font-medium tracking-[-0.025em] text-balance sm:text-6xl lg:text-[4.1rem]">
              Trace every idea from <em className="text-l1">need</em> to <em className="text-l4">interface</em>.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-pretty text-ink-soft">
              Throughline is a canvas of stickies, stacked into four layers of context. Connect a user need and a
              business goal to the specs, flows and screens that serve them — and see exactly what a change upstream
              affects downstream.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <PrimaryButton href={SIGN_IN_HREF} className="px-5 py-3 text-base">Get started free</PrimaryButton>
              <Link href="#how-it-thinks" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
                See how it thinks <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ol className="mt-10 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-ink-faint" aria-label="The four layers">
              {LAYERS.map((l, i) => (
                <li key={l.id} className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${TONE[l.tone].bg}`} aria-hidden="true" />
                  <span>{l.short}</span>
                  {i < LAYERS.length - 1 && <span aria-hidden="true" className="text-rule">→</span>}
                </li>
              ))}
            </ol>
          </div>
          <div className="mx-auto w-full max-w-[520px] lg:max-w-none lg:pl-4">
            <LayerStackVisual />
          </div>
        </div>
      </section>

      {/* ---------- How it thinks ---------- */}
      <section id="how-it-thinks" className="scroll-mt-16 border-t border-rule bg-paper-deep/60">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-28">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>How it thinks</Eyebrow>
            <h2 className="mt-3 font-display text-4xl leading-[1.08] font-medium tracking-[-0.02em] text-balance sm:text-5xl">
              Four layers of context on one surface.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              Each layer is a board of stickies. While you work on one, the others stay visible behind it, faded by
              distance — so the reason for a screen is never more than a glance away.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-ink-faint">
              Here’s one thread, followed from a user need and a business goal down to the screen that serves them.
            </p>
          </div>
          <LayerThread />
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="scroll-mt-16 border-t border-rule">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.08] font-medium tracking-[-0.02em] text-balance sm:text-5xl">
            As simple as stickies. As connected as the real thing.
          </h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col rounded-2xl border border-rule bg-white/55 p-5">
                <div className="dot-grid-static rounded-xl bg-paper-deep/70 p-3">
                  <StepArt step={(i + 1) as 1 | 2 | 3} />
                </div>
                <p className="mt-5 font-mono text-xs font-medium tracking-[0.1em] text-ink-faint">STEP {i + 1}</p>
                <h3 className="mt-1 font-display text-2xl font-medium">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="border-t border-rule">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => {
              const tone = TONE[LAYERS[i % LAYERS.length].tone]
              return (
                <li key={f.title}>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone.soft} ${tone.text}`}>
                    <f.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-medium text-ink">{f.title}</h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">{f.body}</p>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* ---------- Closing CTA ---------- */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-ink px-6 py-16 text-paper sm:px-12 sm:py-20">
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            {LAYERS.map((l, i) => (
              <path
                key={l.id}
                d={`M 38 105 C 58 ${88 - i * 4}, 74 ${58 + i * 6}, 105 ${18 + i * 12}`}
                stroke={TONE[l.tone].hex}
                strokeOpacity={0.6}
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            ))}
          </svg>
          <div className="relative max-w-xl">
            <h2 className="font-display text-4xl leading-[1.05] font-medium tracking-[-0.02em] text-balance sm:text-5xl">
              Start with a sticky. <em className="text-paper/70">Follow the thread.</em>
            </h2>
            <p className="mt-4 text-lg text-paper/70">
              Bring the messy whiteboard. Throughline gives it depth.
            </p>
            <PrimaryButton href={SIGN_IN_HREF} tone="paper" className="mt-8 px-5 py-3 text-base">
              Get started free
            </PrimaryButton>
          </div>
        </div>
      </section>
    </>
  )
}
