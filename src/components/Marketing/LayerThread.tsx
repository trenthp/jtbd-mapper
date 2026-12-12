import { LAYERS, typeDef, type LayerDef } from '@/lib/entityTypes'
import { TONE } from './brand'

// One worked example, followed from a user need down to the screen that
// serves it. Layer names and blurbs come from LAYERS; only the example copy
// lives here, keyed by layer id.

interface ExampleSticky { type: string; text: string }

const EXAMPLE: Record<number, { stickies: ExampleSticky[]; link?: string }> = {
  1: {
    stickies: [
      { type: 'user_job', text: 'When I split a bill with friends, I want to see who still owes, so I can stop chasing people.' },
      { type: 'business_objective', text: 'Cut “who paid?” support tickets by 20% this quarter.' },
    ],
  },
  2: {
    link: 'derives from',
    stickies: [
      { type: 'functional_spec', text: 'Show each person’s outstanding balance, updated the moment someone pays.' },
    ],
  },
  3: {
    link: 'informs',
    stickies: [
      { type: 'interaction_spec', text: 'Open the bill → tap a person → see their items → send a friendly nudge.' },
    ],
  },
  4: {
    link: 'supports',
    stickies: [
      { type: 'interface_element', text: 'Balance list with avatars, amount chips and a one-tap “Nudge” button.' },
    ],
  },
}

function StickyCard({ sticky, layer, secondary }: { sticky: ExampleSticky; layer: LayerDef; secondary?: boolean }) {
  const def = typeDef(sticky.type)
  const tone = TONE[layer.tone]
  const Icon = def.icon
  return (
    <div
      className={`rounded-md p-3.5 shadow-[0_1px_0_rgb(22_22_29/0.06),0_6px_16px_-8px_rgb(22_22_29/0.25)] ring-1 ${tone.ring} ${secondary ? 'sm:mt-5' : ''}`}
      style={{ backgroundColor: tone.sticky }}
    >
      <p className={`flex items-center gap-1.5 font-mono text-[0.68rem] font-medium tracking-[0.08em] uppercase ${tone.text}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {def.name}
      </p>
      <p className="mt-1.5 text-[0.94rem] leading-snug text-ink">{sticky.text}</p>
    </div>
  )
}

export function LayerThread() {
  return (
    <ol className="relative">
      {/* the thread */}
      <span
        aria-hidden="true"
        className="absolute top-3 bottom-10 left-[11px] w-[2px] rounded-full bg-linear-to-b from-l1 via-l3 to-l4 opacity-70"
      />
      {LAYERS.map(layer => {
        const tone = TONE[layer.tone]
        const example = EXAMPLE[layer.id]
        return (
          <li key={layer.id} className="relative pb-10 pl-10 last:pb-0 sm:pl-12">
            <span
              aria-hidden="true"
              className={`absolute top-1.5 left-0 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-paper ${tone.bg}`}
            >
              <span className="h-2 w-2 rounded-full bg-paper" />
            </span>
            {example?.link && (
              <p className="mb-2 font-mono text-[0.7rem] tracking-[0.06em] text-ink-faint uppercase">
                ↑ {example.link} layer {layer.id - 1}
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8">
              <div>
                <p className={`font-mono text-xs font-medium tracking-[0.1em] ${tone.text}`}>
                  LAYER {String(layer.id).padStart(2, '0')}
                </p>
                <h3 className="mt-1 font-display text-2xl leading-tight font-medium text-ink">{layer.name}</h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">{layer.blurb}.</p>
              </div>
              {example && (
                <div className={`grid gap-3 ${example.stickies.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {example.stickies.map((s, i) => (
                    <StickyCard key={s.type} sticky={s} layer={layer} secondary={i > 0} />
                  ))}
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
