import { ArrowDown } from 'lucide-react'
import { LAYERS_TOP_DOWN, FOUNDATION_LAYER_ID, typeDef, type LayerDef } from '@/lib/entityTypes'
import { TONE, layerNo } from './brand'

// One worked example, read as a stack: the screen at the top, traced down
// through the decisions beneath it to the foundation it serves. Layer names
// and blurbs come from LAYERS; only the example copy lives here, keyed by
// layer id. `link` is how a layer's card relates to the layer below it.

interface ExampleCard { type: string; text: string }

const EXAMPLE: Record<number, { cards: ExampleCard[]; link?: string }> = {
  4: {
    link: 'supports',
    cards: [
      { type: 'interface_element', text: 'Balance list with avatars, amount chips and a one-tap “Nudge” button.' },
    ],
  },
  3: {
    link: 'informs',
    cards: [
      { type: 'interaction_spec', text: 'Open the bill → tap a person → see their items → send a friendly nudge.' },
    ],
  },
  2: {
    link: 'derives from',
    cards: [
      { type: 'functional_spec', text: 'Show each person’s outstanding balance, updated the moment someone pays.' },
    ],
  },
  1: {
    cards: [
      { type: 'user_job', text: 'When I split a bill with friends, I want to see who still owes, so I can stop chasing people.' },
      { type: 'business_objective', text: 'Cut “who paid?” support tickets by 20% this quarter.' },
    ],
  },
}

function ExampleCardView({ card, layer }: { card: ExampleCard; layer: LayerDef }) {
  const def = typeDef(card.type)
  const tone = TONE[layer.tone]
  const Icon = def.icon
  return (
    <div className="border-2 border-ink bg-white">
      <p className={`mono-label flex items-center gap-1.5 px-3 py-1.5 ${tone.bg} ${tone.fg}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {def.name}
      </p>
      <p className="px-3 py-3 text-[0.95rem] leading-snug text-ink">{card.text}</p>
    </div>
  )
}

export function LayerThread() {
  return (
    <ol>
      {LAYERS_TOP_DOWN.map(layer => {
        const tone = TONE[layer.tone]
        const example = EXAMPLE[layer.id]
        const foundation = layer.id === FOUNDATION_LAYER_ID
        return (
          <li key={layer.id} className="relative pb-6 pl-11 last:pb-0 sm:pl-14">
            {/* the thread, from this layer's marker down to the next */}
            {!foundation && <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13px] w-[2px] bg-ink" />}
            <span
              aria-hidden="true"
              className={`absolute top-0 left-0 flex h-7 w-7 items-center justify-center border-2 border-ink font-mono text-[11px] font-medium ${tone.bg} ${tone.fg}`}
            >
              {layerNo(layer.id)}
            </span>
            <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8">
              <div>
                <p className="mono-label text-ink-soft">
                  Layer {layerNo(layer.id)}{foundation && <> · <span className="text-ink">Foundation</span></>}
                </p>
                <h3 className="mt-1 font-display text-2xl leading-[1.05] font-black tracking-[-0.02em] text-ink">{layer.name}</h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">
                  {layer.blurb}.{foundation && ' What must stay true, with no solutions in it.'}
                </p>
              </div>
              {example && (
                <div className={`grid gap-3 ${example.cards.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {example.cards.map(c => <ExampleCardView key={c.type} card={c} layer={layer} />)}
                </div>
              )}
            </div>
            {example?.link && (
              <p className="mono-label mt-5 flex items-center gap-1.5 text-ink-soft">
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                {example.link} layer {layerNo(layer.id - 1)}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
