'use client'

import { useEffect, useRef, useState } from 'react'
import { LAYERS, LAYERS_TOP_DOWN, stackLabel, typeDef } from '@/lib/entityTypes'
import { FLAG_HEX, INK, TONE, WHITE, layerNo } from './brand'
import { STORY_INTRO, STORY_STEPS, type StoryStepId } from './copy'

// "How it works" as a scrolling story: a pinned diagram builds the stack from
// the foundation up, one layer per step, then shows a foundation edit flagging
// everything built on it. Steps are plain text in the page; the diagram only
// mirrors the step nearest the reading line, so it is aria-hidden. Motion is
// CSS transitions only, switched off under prefers-reduced-motion.

const H2 = 'font-display text-4xl leading-[0.98] font-black tracking-[-0.03em] text-balance sm:text-5xl'

// ---------- Diagram geometry (SVG user units) ----------

// Kept narrow so the cards stay readable when the diagram shrinks to a phone.
const VB_W = 440
const BAND_H = 112
const BAND_GAP = 10
const VB_H = 8 + 4 * BAND_H + 3 * BAND_GAP + 8
const CARD_W = 200
const CARD_H = 78

const bandY = (layer: number) => 8 + (4 - layer) * (BAND_H + BAND_GAP)
const cardTop = (layer: number) => bandY(layer) + 30

type CardId = 'job' | 'objective' | 'spec' | 'flow' | 'screen'

interface StoryCard {
  id: CardId
  layer: number
  type: string
  x: number
  lines: [string, string]
  /** Text after the foundation edit, if it changes. */
  editedLines?: [string, string]
}

// The example thread. Two-line titles are pre-broken to fit CARD_W at 13.5px.
const CARDS: StoryCard[] = [
  { id: 'job', layer: 1, type: 'user_job', x: 8, lines: ['See who still owes,', 'without chasing people'] },
  {
    id: 'objective', layer: 1, type: 'business_objective', x: 232,
    lines: ['Cut “who paid?” tickets', 'by 20% this quarter'],
    editedLines: ['Cut “who paid?” tickets', 'by 40% this quarter'],
  },
  { id: 'spec', layer: 2, type: 'functional_spec', x: 120, lines: ['Live balance per person,', 'updated as people pay'] },
  { id: 'flow', layer: 3, type: 'interaction_spec', x: 200, lines: ['Tap a person, see what', 'they owe, send a nudge'] },
  { id: 'screen', layer: 4, type: 'interface_element', x: 90, lines: ['Balance list with a', 'one-tap Nudge button'] },
]

const byId = Object.fromEntries(CARDS.map(c => [c.id, c])) as Record<CardId, StoryCard>

/** [upper, lower]: each decision traces down to what it serves. */
const LINKS: [CardId, CardId][] = [
  ['screen', 'flow'],
  ['flow', 'spec'],
  ['spec', 'job'],
  ['spec', 'objective'],
]

/** Cards built on the objective, in the order the flag reaches them, and the delay for each. */
const FLAG_DELAY: Partial<Record<CardId, number>> = { spec: 0, flow: 220, screen: 440 }
/** Links the change travels along. */
const CHANGE_PATH = new Set(['spec-objective', 'flow-spec', 'screen-flow'])

const MONO = 'var(--font-jetbrains-mono), ui-monospace, monospace'
const SANS = 'var(--font-archivo), ui-sans-serif, sans-serif'
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)'

interface Frame {
  /** Highest layer id built so far. */
  built: number
  edited: boolean
  flagged: boolean
}

function frameFor(step: StoryStepId): Frame {
  switch (step) {
    case 'foundation': return { built: 1, edited: false, flagged: false }
    case 'spec': return { built: 2, edited: false, flagged: false }
    case 'flow': return { built: 3, edited: false, flagged: false }
    case 'screen': return { built: 4, edited: false, flagged: false }
    case 'change': return { built: 4, edited: true, flagged: true }
    case 'review': return { built: 4, edited: true, flagged: false }
  }
}

const toneOf = (layer: number) => TONE[LAYERS.find(l => l.id === layer)!.tone]

function Tag({ x, label, kind }: { x: number; label: string; kind: 'review' | 'edited' }) {
  const w = label.length * 6.4 + 14
  return (
    <g transform={`translate(${x - w} -9)`}>
      <rect width={w} height={18} fill={kind === 'review' ? FLAG_HEX : INK} stroke={INK} strokeWidth={1} />
      <text x={7} y={12.5} fontSize={9.5} letterSpacing={0.8} fill={kind === 'review' ? INK : WHITE} style={{ fontFamily: MONO, fontWeight: 700 }}>
        {label}
      </text>
    </g>
  )
}

function Card({ card, frame }: { card: StoryCard; frame: Frame }) {
  const built = card.layer <= frame.built
  const tone = toneOf(card.layer)
  const flagDelay = FLAG_DELAY[card.id]
  const flagged = frame.flagged && flagDelay !== undefined
  const lines = frame.edited && card.editedLines ? card.editedLines : card.lines
  const label = `${layerNo(card.layer)} · ${typeDef(card.type).name.toUpperCase()}`
  return (
    <g
      className="motion-reduce:!transition-none"
      style={{
        opacity: built ? 1 : 0,
        transform: built ? 'none' : 'translateY(-16px)',
        transition: `opacity 420ms ${EASE} 120ms, transform 420ms ${EASE} 120ms`,
      }}
    >
      <g transform={`translate(${card.x} ${cardTop(card.layer)})`}>
        {flagDelay !== undefined && (
          <rect
            x={-6} y={-6} width={CARD_W + 12} height={CARD_H + 12}
            fill={FLAG_HEX} stroke={INK} strokeWidth={1}
            className="motion-reduce:!transition-none"
            style={{ opacity: flagged ? 1 : 0, transition: `opacity 260ms linear ${flagged ? flagDelay + 200 : 0}ms` }}
          />
        )}
        <rect x={0.5} y={0.5} width={CARD_W - 1} height={CARD_H - 1} fill={WHITE} stroke={INK} strokeWidth={1} />
        <rect width={CARD_W} height={8} fill={tone.hex} />
        <rect y={8} width={CARD_W} height={1} fill={INK} />
        <text x={11} y={25} fontSize={9.5} letterSpacing={0.8} fill={INK} style={{ fontFamily: MONO, fontWeight: 500 }}>{label}</text>
        {lines.map((line, i) => (
          <text key={i} x={11} y={47 + i * 17} fontSize={13.5} fill={INK} style={{ fontFamily: SANS, fontWeight: 700 }}>{line}</text>
        ))}
        {flagDelay !== undefined && (
          <g
            className="motion-reduce:!transition-none"
            style={{ opacity: flagged ? 1 : 0, transition: `opacity 200ms linear ${flagged ? flagDelay + 200 : 0}ms` }}
          >
            <Tag x={CARD_W + 6} label="REVIEW" kind="review" />
          </g>
        )}
        {card.editedLines && (
          <g className="motion-reduce:!transition-none" style={{ opacity: frame.flagged ? 1 : 0, transition: 'opacity 200ms linear' }}>
            <Tag x={CARD_W - 8} label="EDITED" kind="edited" />
          </g>
        )}
      </g>
    </g>
  )
}

function Thread({ upper, lower, frame }: { upper: StoryCard; lower: StoryCard; frame: Frame }) {
  const drawn = upper.layer <= frame.built
  const onPath = frame.flagged && CHANGE_PATH.has(`${upper.id}-${lower.id}`)
  const x1 = upper.x + CARD_W / 2
  const y1 = cardTop(upper.layer) + CARD_H
  const x2 = lower.x + CARD_W / 2
  const y2 = cardTop(lower.layer)
  const bend = (y2 - y1) * 0.55
  const d = `M${x1} ${y1} C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`
  return (
    <g>
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={INK}
        className="motion-reduce:!transition-none"
        style={{
          strokeWidth: onPath ? 3 : 1.5,
          strokeDasharray: 1,
          strokeDashoffset: drawn ? 0 : 1,
          transition: `stroke-dashoffset 520ms ${EASE} ${drawn ? 380 : 0}ms, stroke-width 200ms linear`,
        }}
      />
      <rect
        x={x2 - 3} y={y2 - 3} width={6} height={6} fill={INK}
        className="motion-reduce:!transition-none"
        style={{ opacity: drawn ? 1 : 0, transition: `opacity 150ms linear ${drawn ? 820 : 0}ms` }}
      />
    </g>
  )
}

function Band({ layer, frame }: { layer: (typeof LAYERS)[number]; frame: Frame }) {
  const built = layer.id <= frame.built
  const tone = TONE[layer.tone]
  const y = bandY(layer.id)
  const label = `${layerNo(layer.id)} · ${stackLabel(layer).toUpperCase()}`
  const labelW = label.length * 6.6 + 16
  return (
    <g>
      <rect
        x={0.75} y={y + 0.75} width={VB_W - 1.5} height={BAND_H - 1.5} fill="none"
        className="motion-reduce:!transition-none"
        style={{
          stroke: built ? tone.hex : INK,
          strokeOpacity: built ? 1 : 0.35,
          strokeWidth: built ? 1.5 : 1,
          strokeDasharray: built ? 'none' : '5 5',
          transition: 'stroke 300ms linear, stroke-opacity 300ms linear',
        }}
      />
      <rect
        x={0} y={y} width={labelW} height={20} fill={tone.hex}
        className="motion-reduce:!transition-none"
        style={{ opacity: built ? 1 : 0, transition: 'opacity 300ms linear' }}
      />
      <text
        x={8} y={y + 14} fontSize={10} letterSpacing={0.9}
        className="motion-reduce:!transition-none"
        style={{ fontFamily: MONO, fontWeight: 500, fill: built ? tone.onHex : INK, fillOpacity: built ? 1 : 0.5, transition: 'fill 300ms linear' }}
      >
        {label}
      </text>
      {!built && (
        <text x={VB_W - 12} y={y + BAND_H / 2 + 4} fontSize={10} letterSpacing={0.9} textAnchor="end" fill={INK} fillOpacity={0.45} style={{ fontFamily: MONO, fontWeight: 500 }}>
          NOT DECIDED YET
        </text>
      )}
    </g>
  )
}

function Diagram({ step }: { step: StoryStepId }) {
  const frame = frameFor(step)
  return (
    <svg viewBox={`-8 -12 ${VB_W + 16} ${VB_H + 16}`} className="block h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {LAYERS_TOP_DOWN.map(l => <Band key={l.id} layer={l} frame={frame} />)}
      {LINKS.map(([u, l]) => <Thread key={`${u}-${l}`} upper={byId[u]} lower={byId[l]} frame={frame} />)}
      {CARDS.map(c => <Card key={c.id} card={c} frame={frame} />)}
    </svg>
  )
}

function StepMark({ layer, id }: { layer: number | null; id: StoryStepId }) {
  const bg = layer !== null ? TONE[LAYERS.find(l => l.id === layer)!.tone].bg : id === 'review' ? 'bg-ink' : 'bg-flag'
  return <span className={`inline-block h-3 w-3 shrink-0 border border-ink ${bg}`} aria-hidden="true" />
}

export function StackStory() {
  const [active, setActive] = useState(0)
  const stepRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    // A reading line 66% down the viewport: below the pinned diagram on a
    // phone, a little under centre on a desktop. The active step is the last
    // one whose text has reached it, so a jump (anchor link, reload mid-page,
    // End key) lands on the right frame too. One read per animation frame.
    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight * 0.66
      let next = 0
      stepRefs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= line) next = i
      })
      setActive(next)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const step = STORY_STEPS[active]

  return (
    <section id="how-it-works" className="scroll-mt-16 border-b-2 border-ink bg-white">
      <div className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:pt-28">
        <p className="mono-label text-ink-soft">{STORY_INTRO.label}</p>
        <h2 className={`mt-3 max-w-2xl ${H2}`}>{STORY_INTRO.title}</h2>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{STORY_INTRO.body}</p>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:pb-28">
        {/* The pinned diagram: under the nav on a phone, beside the steps on a desktop. */}
        <div className="sticky top-16 z-20 -mx-4 bg-white px-4 pt-6 pb-3 sm:-mx-6 sm:px-6 lg:top-24 lg:order-2 lg:mx-0 lg:self-start lg:px-0 lg:pt-10 lg:pb-0">
          <div className="flex h-[52svh] min-h-[300px] flex-col border border-ink bg-paper lg:h-[calc(100svh-9rem)] lg:max-h-[700px]">
            <div className="grid-paper min-h-0 flex-1 p-2 sm:p-5">
              <Diagram step={step.id} />
            </div>
            <div
              aria-hidden="true"
              className={`flex items-center gap-3 border-t border-ink px-3 py-2 transition-colors motion-reduce:transition-none ${step.id === 'change' ? 'bg-flag' : 'bg-white'}`}
            >
              <span className="flex gap-1">
                {STORY_STEPS.map((s, i) => (
                  <span key={s.id} className={`h-2 w-2 border border-ink ${i <= active ? 'bg-ink' : ''}`} />
                ))}
              </span>
              <span className="mono-label min-w-0 text-ink">{step.status}</span>
            </div>
          </div>
        </div>

        <ol className="lg:order-1">
          {STORY_STEPS.map((s, i) => (
            <li
              key={s.id}
              className="flex min-h-[60svh] items-start pt-8 lg:min-h-[78svh] lg:items-center lg:pt-0"
            >
              <div
                ref={el => { stepRefs.current[i] = el }}
                className={`max-w-md transition-opacity duration-300 motion-reduce:transition-none ${i === active ? 'opacity-100' : 'opacity-35'}`}
              >
                <p className="mono-label flex items-center gap-2 text-ink-soft">
                  <StepMark layer={s.layer} id={s.id} />
                  <span>{layerNo(i + 1)} / {layerNo(STORY_STEPS.length)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{s.kicker}</span>
                </p>
                <h3 className="mt-3 font-display text-3xl leading-[1.02] font-black tracking-[-0.025em] text-balance sm:text-4xl">{s.title}</h3>
                <p className="mt-3 text-lg leading-relaxed text-ink-soft">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
