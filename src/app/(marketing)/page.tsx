import Link from 'next/link'
import { ArrowDown, Flag, Layers, Smartphone, Waypoints, type LucideIcon } from 'lucide-react'
import { CONNECTION_TYPES, LAYERS, LAYERS_TOP_DOWN, stackLabel } from '@/lib/entityTypes'
import { LayerStackVisual } from '@/components/Marketing/LayerStackVisual'
import { LayerThread } from '@/components/Marketing/LayerThread'
import { StepArt } from '@/components/Marketing/StepArt'
import { PrimaryButton } from '@/components/Marketing/SiteChrome'
import { SIGN_IN_HREF, TONE, layerNo } from '@/components/Marketing/brand'

export const dynamic = 'force-static'

const connectionWords = CONNECTION_TYPES.map(t => t.toLowerCase().replace(/_/g, ' '))

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Lay the foundation',
    body: 'Write down what people need to get done and what the business needs. Jobs and objectives only, no solutions.',
  },
  {
    title: 'Decide above it',
    body: 'Add specs, interactions and screens on the layers above, and connect each one down to what it serves.',
  },
  {
    title: 'See what a change touches',
    body: 'Edit a foundation card and everything built on it is flagged, ready for you to review and clear.',
  },
]

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Layers,
    title: 'The whole stack in view',
    body: 'Work on one layer while the others stay visible behind it, faded by distance. The reason for a screen is a glance away.',
  },
  {
    icon: Waypoints,
    title: 'Every decision traces down',
    body: `Connect a card to what it serves on the layer below: ${connectionWords.slice(0, -1).join(', ')} or ${connectionWords.at(-1)}.`,
  },
  {
    icon: Flag,
    title: 'Changes are flagged',
    body: 'Edit the foundation and everything built on it joins a review queue, so nothing quietly goes stale.',
  },
  {
    icon: Smartphone,
    title: 'Works on a phone',
    body: 'Pan, pinch and edit on a small screen. The whole board, not a read-only preview.',
  },
]

const H2 = 'font-display text-4xl leading-[0.98] font-black tracking-[-0.03em] text-balance sm:text-5xl'

export default function LandingPage() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="border-b-[3px] border-ink">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8 lg:pt-20 lg:pb-24">
          <div className="max-w-xl">
            <p className="mono-label flex items-center gap-2 text-ink-soft">
              <span className="flex flex-col" aria-hidden="true">
                {LAYERS_TOP_DOWN.map(l => <span key={l.id} className={`h-[3px] w-4 ${TONE[l.tone].bg}`} />)}
              </span>
              Product planning in four layers
            </p>
            <h1 className="mt-5 font-display text-[2.6rem] leading-[0.98] font-black tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.4rem]">
              Protect the foundation. Decide everything above it.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-pretty text-ink-soft">
              User jobs and business objectives sit at the bottom: what must stay true, with no solutions in it.
              Specs, interactions and screens are decisions built on top, and each one traces back down. Change the
              foundation and Throughline flags what was built on it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <PrimaryButton href={SIGN_IN_HREF} className="h-12 px-5 text-base">Get started free</PrimaryButton>
              <Link
                href="#the-stack"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-ink underline decoration-2 underline-offset-4 hover:decoration-[3px]"
              >
                See the stack <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[520px] lg:max-w-none lg:pl-4">
            <LayerStackVisual />
          </div>
        </div>
      </section>

      {/* ---------- The stack ---------- */}
      <section id="the-stack" className="scroll-mt-16 border-b-[3px] border-ink bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-28">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="mono-label text-ink-soft">The stack</p>
            <h2 className={`mt-3 ${H2}`}>Everything above the foundation is a decision.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              The foundation holds what people need to get done and what the business needs. Each layer above it is
              a choice made to serve that: a spec, an interaction, a screen. While you work on one layer, the others
              stay in view.
            </p>
            <ol className="mt-8 border-2 border-ink" aria-label="The four layers, top to bottom">
              {LAYERS_TOP_DOWN.map(l => (
                <li key={l.id} className={`flex items-center gap-3 border-ink px-3 py-2 not-last:border-b-2 ${TONE[l.tone].bg} ${TONE[l.tone].fg}`}>
                  <span className="font-mono text-xs font-medium">{layerNo(l.id)}</span>
                  <span className="text-sm font-bold">{stackLabel(l)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">
              One thread, read from the screen down to the need and the goal it serves.
            </p>
          </div>
          <LayerThread />
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="scroll-mt-16 border-b-[3px] border-ink">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <p className="mono-label text-ink-soft">How it works</p>
          <h2 className={`mt-3 max-w-2xl ${H2}`}>Build up from the foundation.</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col border-2 border-ink bg-white">
                <div className="grid-paper border-b-2 border-ink p-3">
                  <StepArt step={(i + 1) as 1 | 2 | 3} />
                </div>
                <div className="p-5">
                  <p className="mono-label text-ink-soft">Step {layerNo(i + 1)}</p>
                  <h3 className="mt-1 font-display text-2xl leading-[1.05] font-black tracking-[-0.02em]">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="border-b-[3px] border-ink">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <ul className="grid gap-[2px] border-2 border-ink bg-ink sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => {
              const tone = TONE[LAYERS[i % LAYERS.length].tone]
              return (
                <li key={f.title} className="bg-paper p-6">
                  <span className={`flex h-10 w-10 items-center justify-center border-2 border-ink ${tone.bg} ${tone.fg}`}>
                    <f.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-bold text-ink">{f.title}</h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">{f.body}</p>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* ---------- Closing CTA ---------- */}
      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-xl">
            <h2 className={H2}>Start with what must stay true.</h2>
            <p className="mt-4 text-lg text-paper/80">
              Write down the foundation. Then decide everything above it, one traceable step at a time.
            </p>
            <PrimaryButton href={SIGN_IN_HREF} tone="paper" className="mt-8 h-12 px-5 text-base">
              Get started free
            </PrimaryButton>
          </div>
        </div>
      </section>
    </>
  )
}
