import Link from 'next/link'
import { ArrowDown, Layers, Smartphone } from 'lucide-react'
import { FOUNDATION_LAYER_ID, LAYERS, LAYERS_TOP_DOWN } from '@/lib/entityTypes'
import { LayerStackVisual } from '@/components/Marketing/LayerStackVisual'
import { StackStory } from '@/components/Marketing/StackStory'
import { CLOSING, FEATURES, HERO, LAYER_ROLE, PROBLEM } from '@/components/Marketing/copy'
import { PrimaryButton } from '@/components/Marketing/SiteChrome'
import { SIGN_IN_HREF, TONE, layerNo } from '@/components/Marketing/brand'

export const dynamic = 'force-static'

const FEATURE_ICON = { stack: Layers, phone: Smartphone }

const H2 = 'font-display text-4xl leading-[0.98] font-black tracking-[-0.03em] text-balance sm:text-5xl'

export default function LandingPage() {
  return (
    <>
      {/* ---------- Hero: an editorial grid with 1px ink rules ---------- */}
      <section className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl sm:px-6">
          <div className="grid gap-px bg-ink sm:border-x sm:border-ink lg:grid-cols-12">
            <div className="flex flex-col gap-1.5 bg-paper px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:col-span-12">
              <p className="mono-label flex items-center gap-2 text-ink">
                <span className="flex flex-col" aria-hidden="true">
                  {LAYERS_TOP_DOWN.map(l => <span key={l.id} className={`h-[3px] w-4 ${TONE[l.tone].bg}`} />)}
                </span>
                {HERO.kicker}
              </p>
              <p className="mono-label text-ink-soft">{HERO.audience}</p>
            </div>

            <div className="bg-paper px-4 pt-10 pb-8 sm:px-5 sm:pt-14 lg:col-span-7 lg:row-start-2 lg:px-8 lg:pt-16 lg:pb-14">
              <h1 className="font-display text-[2.75rem] leading-[0.95] font-black tracking-[-0.04em] sm:text-[4rem] lg:text-[4.4rem] xl:text-[5.1rem]">
                {HERO.headline.lead}{' '}
                <span className="underline decoration-l1 decoration-[0.14em] underline-offset-[0.12em] [text-decoration-skip-ink:none]">
                  {HERO.headline.foundation}
                </span>{' '}
                {HERO.headline.rest}
              </h1>
            </div>

            <div className="bg-paper px-4 py-6 sm:px-5 lg:col-span-4 lg:row-start-3 lg:px-8 lg:py-8">
              <p className="max-w-md text-lg leading-relaxed text-pretty text-ink-soft">{HERO.deck}</p>
            </div>

            <div className="flex flex-col items-start gap-4 bg-paper px-4 py-6 sm:px-5 lg:col-span-3 lg:row-start-3 lg:justify-between lg:px-6 lg:py-8">
              <PrimaryButton href={SIGN_IN_HREF} className="h-12 px-5 text-base lg:w-full">{HERO.cta}</PrimaryButton>
              <div className="flex flex-col gap-3">
                <Link
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-ink underline decoration-1 underline-offset-4 hover:decoration-2"
                >
                  {HERO.secondary} <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </Link>
                <p className="mono-label text-ink-faint">{HERO.ctaNote}</p>
              </div>
            </div>

            <div className="grid-paper flex items-center justify-center px-6 py-10 sm:px-10 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-2 lg:px-8">
              <LayerStackVisual className="max-w-[460px]" />
            </div>

            {/* A stack on a phone (foundation at the bottom), a row reading up from the foundation on wider screens. */}
            <ol className="flex flex-col-reverse gap-px bg-ink sm:grid sm:grid-cols-4 lg:col-span-12" aria-label="The four layers, from the foundation up">
              {LAYERS.map(l => {
                const tone = TONE[l.tone]
                const foundation = l.id === FOUNDATION_LAYER_ID
                return (
                  <li key={l.id} className={`flex items-center gap-4 px-4 py-3 sm:flex-col sm:items-stretch sm:justify-between sm:gap-8 sm:p-5 ${tone.bg} ${tone.fg}`}>
                    <span className="mono-label flex shrink-0 items-center justify-between gap-2">
                      <span>{layerNo(l.id)}</span>
                      <span className="hidden sm:inline">{foundation ? 'Foundation' : 'Decision'}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg leading-tight font-black tracking-[-0.01em]">{l.name}</span>
                      <span className="mt-0.5 block text-sm font-medium">{LAYER_ROLE[l.id]}</span>
                    </span>
                    {foundation && <span className="mono-label sm:hidden">Foundation</span>}
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------- The problem ---------- */}
      <section className="border-b-2 border-ink bg-paper">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-24">
          <p className="mono-label text-ink-soft lg:col-span-3 lg:pt-3">{PROBLEM.label}</p>
          <div className="lg:col-span-9">
            <p className="font-display text-[2rem] leading-[1.04] font-black tracking-[-0.03em] text-balance sm:text-5xl">
              {PROBLEM.statement.map(([text, mark], i) =>
                mark
                  ? <span key={i} className={`px-[0.1em] box-decoration-clone ${mark === 'why' ? 'bg-l1 text-ink' : 'bg-l4 text-white'}`}>{text}</span>
                  : <span key={i}>{text}</span>,
              )}
            </p>
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-soft">{PROBLEM.answer}</p>
          </div>
        </div>
      </section>

      <StackStory />

      {/* ---------- In practice ---------- */}
      <section className="border-b-2 border-ink">
        <div className="mx-auto grid max-w-6xl gap-6 py-16 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-20">
          <p className="mono-label px-4 text-ink-soft sm:px-0 lg:col-span-3 lg:pt-6">{FEATURES.label}</p>
          <ul className="grid gap-px border-y border-ink bg-ink sm:grid-cols-2 sm:border-x lg:col-span-9">
            {FEATURES.items.map(f => {
              const tone = TONE[LAYERS.find(l => l.id === f.layer)!.tone]
              const Icon = FEATURE_ICON[f.icon]
              return (
                <li key={f.title} className="bg-paper p-6 sm:p-8">
                  <span className={`flex h-10 w-10 items-center justify-center border border-ink ${tone.bg} ${tone.fg}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-6 font-display text-2xl leading-[1.05] font-black tracking-[-0.02em] text-ink">{f.title}</h3>
                  <p className="mt-2 text-lg leading-relaxed text-ink-soft">{f.body}</p>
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
            <h2 className={H2}>{CLOSING.title}</h2>
            <p className="mt-4 text-lg text-paper/80">{CLOSING.body}</p>
            <PrimaryButton href={SIGN_IN_HREF} tone="paper" className="mt-8 h-12 px-5 text-base">
              {CLOSING.cta}
            </PrimaryButton>
            <p className="mono-label mt-4 text-paper/70">{CLOSING.note}</p>
          </div>
        </div>
      </section>
    </>
  )
}
