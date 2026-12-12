// A small worked example every new account starts with, so the first canvas
// isn't blank. One thread runs from a user need and a business objective down
// to the screens that serve them.
import { randomUUID } from 'node:crypto'
import { ConnectionType } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export interface SampleCard {
  key: string
  type: string
  layer: number
  title: string
  description: string
  /** Column 0 or 1; layers are offset slightly so faded layers peek out. */
  col: number
}

export const CARDS: SampleCard[] = [
  { key: 'job', type: 'user_job', layer: 1, col: 0,
    title: 'Plan a week of dinners in minutes',
    description: 'Busy parents want a plan they can trust without browsing dozens of recipes.' },
  { key: 'goal', type: 'business_objective', layer: 1, col: 1,
    title: 'Grow weekly active planners',
    description: 'New users save their first plan during their first session.' },

  { key: 'generate', type: 'functional_spec', layer: 2, col: 0,
    title: 'Generate a 5-day plan from preferences',
    description: 'Use dietary needs, cooking time and pantry items to propose dinners.' },
  { key: 'recipes', type: 'content_requirement', layer: 2, col: 1,
    title: 'Recipe cards show time and effort',
    description: 'Total time, effort level and key ingredients are visible before opening a recipe.' },

  { key: 'swap', type: 'interaction_spec', layer: 3, col: 0,
    title: 'Swap a dinner in one tap',
    description: 'Each day offers three alternatives inline, with no page change.' },
  { key: 'save', type: 'interaction_spec', layer: 3, col: 1,
    title: 'Review, then save the week',
    description: 'One primary action per step: review the days, then save the plan.' },

  { key: 'screen', type: 'interface_element', layer: 4, col: 0,
    title: 'Weekly plan screen',
    description: 'A list of days, each a card with photo, title, time and a swap button.' },
  { key: 'button', type: 'interface_element', layer: 4, col: 1,
    title: '“Save this week” button',
    description: 'Sticky primary button at the bottom of the plan screen.' },
]

/**
 * Each layer sits a card-height lower and slightly right of the one above, so
 * the faded layers behind the current one read as a staircase rather than a
 * pile of overlapping text.
 */
export function samplePosition(c: Pick<SampleCard, 'col' | 'layer'>) {
  return { positionX: 80 + c.col * 340 + (c.layer - 1) * 30, positionY: 80 + (c.layer - 1) * 170 }
}

/** [from, to]: the deeper card supports the one on the layer above it. */
const LINKS: Array<[string, string]> = [
  ['generate', 'job'],
  ['generate', 'goal'],
  ['recipes', 'job'],
  ['swap', 'generate'],
  ['swap', 'recipes'],
  ['save', 'generate'],
  ['screen', 'swap'],
  ['button', 'save'],
]

export async function createSampleProject(userId: string): Promise<void> {
  const ids = new Map(CARDS.map(c => [c.key, randomUUID()]))
  const layerOf = new Map(CARDS.map(c => [c.key, c.layer]))

  await prisma.$transaction(async tx => {
    const project = await tx.project.create({
      data: {
        name: 'Sample: meal-planning app',
        description: 'A worked example. Edit it, or delete it once you have your own.',
        ownerId: userId,
      },
    })
    await tx.entity.createMany({
      data: CARDS.map(c => ({
        id: ids.get(c.key)!,
        projectId: project.id,
        type: c.type,
        layer: c.layer,
        title: c.title,
        description: c.description,
        data: {},
        ...samplePosition(c),
      })),
    })
    await tx.layerConnection.createMany({
      data: LINKS.map(([from, to]) => ({
        projectId: project.id,
        fromEntityId: ids.get(from)!,
        toEntityId: ids.get(to)!,
        fromLayer: layerOf.get(from)!,
        toLayer: layerOf.get(to)!,
        connectionType: ConnectionType.SUPPORTS,
        createdBy: userId,
      })),
    })
  })
}
