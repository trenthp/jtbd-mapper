// Landing page copy, in one place so the words can be edited without touching
// layout. Layer names and colours still come from LAYERS in lib/entityTypes.

export const HERO = {
  kicker: 'Product planning in four layers',
  audience: 'For product managers, designers and founders',
  /** The headline, split so the foundation line can carry its orange rule. */
  headline: { lead: 'Protect the', foundation: 'foundation.', rest: 'Decide everything above it.' },
  deck: 'User needs and business goals get a layer of their own. Every spec, flow and screen above them traces back down.',
  cta: 'Get started free',
  ctaNote: 'Free. You start with a guided first map.',
  secondary: 'See how it works',
}

/** One line per layer for the hero's layer strip, keyed by layer id. */
export const LAYER_ROLE: Record<number, string> = {
  1: 'What must stay true',
  2: 'What it must do',
  3: 'How it flows',
  4: 'What people see',
}

/** The two points the story doesn't show. `layer` picks the icon chip's colour. */
export const FEATURES = {
  label: 'In practice',
  items: [
    {
      icon: 'stack' as const,
      layer: 4,
      title: 'The whole stack in view',
      body: 'Work on one layer while the others stay visible behind it, faded by distance. The reason for a screen is always a glance away.',
    },
    {
      icon: 'phone' as const,
      layer: 3,
      title: 'The whole board on a phone',
      body: 'Pan, pinch, connect and edit on a small screen. The real board, not a read-only preview.',
    },
  ],
}

export const CLOSING = {
  title: 'Start with what must stay true.',
  body: 'Write down the foundation. Then decide everything above it, one traceable step at a time.',
  cta: 'Get started free',
  note: 'Free. You start with a guided first map.',
}

export const NAV = { howItWorks: 'How it works' }

export const PROBLEM = {
  label: 'The problem',
  /** [text, highlight]: 'why' draws on the foundation orange, 'what' on the interface blue. */
  statement: [
    ['Most plans mix the '],
    ['why', 'why'],
    [' with the '],
    ['what', 'what'],
    ['. When the '],
    ['why', 'why'],
    [' changes, no one knows which screens to revisit.'],
  ] as [string, ('why' | 'what')?][],
  answer: 'Throughline keeps them apart, and keeps them connected.',
}

export const STORY_INTRO = {
  label: 'How it works',
  title: 'Build up from the foundation.',
  body: 'Follow one feature, the “who still owes” view in a bill-splitting app, from the reason it exists up to the screen.',
}

export type StoryStepId = 'foundation' | 'spec' | 'flow' | 'screen' | 'change' | 'review'

export interface StoryStep {
  id: StoryStepId
  /** Layer whose colour marks the step; null for the flag steps. */
  layer: number | null
  kicker: string
  title: string
  body: string
  /** Mono status line under the diagram. */
  status: string
}

export const STORY_STEPS: StoryStep[] = [
  {
    id: 'foundation',
    layer: 1,
    kicker: 'Layer 01 · Foundation',
    title: 'Start with what must stay true.',
    body: 'The bottom layer holds the user’s job and the business objective. No solutions yet, only the reasons. Everything else in the plan answers to them.',
    status: 'Foundation · 2 cards · no solutions',
  },
  {
    id: 'spec',
    layer: 2,
    kicker: 'Layer 02 · Specifications',
    title: 'Decide what it must do.',
    body: 'A spec sits on the layer above and connects down to the need and the goal it serves. A card that traces down to nothing is marked untraced.',
    status: 'Layer 02 · 1 decision · traced down',
  },
  {
    id: 'flow',
    layer: 3,
    kicker: 'Layer 03 · Interactions',
    title: 'Then how it flows.',
    body: 'The interaction is decided on top of the spec and traces down through it, so the reason for every tap is one step away.',
    status: 'Layer 03 · traced through 02',
  },
  {
    id: 'screen',
    layer: 4,
    kicker: 'Layer 04 · Interface Design',
    title: 'The screen comes last.',
    body: 'The interface is the final decision, not the first. Read the thread from any screen down to the job and the goal it exists for.',
    status: '4 layers · one thread',
  },
  {
    id: 'change',
    layer: null,
    kicker: 'When the foundation moves',
    title: 'Change the foundation. See what it touches.',
    body: 'The goal goes from 20% fewer tickets to 40%. Every card built on it is flagged for review, layer by layer, all the way to the screen.',
    status: 'Objective edited · 3 flagged for review',
  },
  {
    id: 'review',
    layer: null,
    kicker: 'Review',
    title: 'Nothing quietly goes stale.',
    body: 'Work through the flags: update a card or confirm it still holds, and clear it. The plan stays true to its foundation.',
    status: '3 reviewed · nothing stale',
  },
]
