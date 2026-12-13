// First-run guide: which steps are done, derived purely from what is on the
// map and which layer is showing. Nothing is stored per step, so reloading
// part-way through resumes wherever the map has got to.
import { typeDef } from '@/lib/entityTypes'
import { CARD_WIDTH } from '@/lib/canvas/cardLayout'

export const USER_NEED_TYPE = 'user_job'
export const OBJECTIVE_TYPE = 'business_objective'
export const SPEC_TYPE = 'functional_spec'

/** The protected layer: wherever user needs live. */
export const FOUNDATION_LAYER = typeDef(USER_NEED_TYPE).layer
/** The first layer of decisions built on it. */
export const NEXT_LAYER = FOUNDATION_LAYER + 1

export type StepId = 'foundation' | 'userNeed' | 'objective' | 'goUp' | 'connect' | 'finish'

/** In order. `finish` is never done by itself: the user closes the guide. */
export const STEP_IDS: StepId[] = ['foundation', 'userNeed', 'objective', 'goUp', 'connect', 'finish']

interface GuideEntity { id: string; layer: number; type: string }
interface GuideConnection { fromEntityId: string; toEntityId: string }

export interface GuideState {
  entities: Iterable<GuideEntity>
  connections: Iterable<GuideConnection>
  currentLayer: number
}

export interface GuideProgress {
  done: Record<StepId, boolean>
  /** The first step not yet done; `finish` once the rest are. */
  current: StepId
  /** How many of the steps before `finish` are done. */
  completed: number
}

export function guideProgress(state: GuideState): GuideProgress {
  const entities = Array.from(state.entities)
  const layerOf = new Map(entities.map(e => [e.id, e.layer]))
  const onFoundation = entities.filter(e => e.layer === FOUNDATION_LAYER)
  const hasNextLayerCard = entities.some(e => e.layer === NEXT_LAYER)

  let connected = false
  for (const c of state.connections) {
    const ends = [layerOf.get(c.fromEntityId), layerOf.get(c.toEntityId)]
    if (ends.includes(FOUNDATION_LAYER) && ends.includes(NEXT_LAYER)) { connected = true; break }
  }

  const done: Record<StepId, boolean> = {
    foundation: onFoundation.length > 0,
    userNeed: onFoundation.some(e => e.type === USER_NEED_TYPE),
    objective: onFoundation.some(e => e.type === OBJECTIVE_TYPE),
    // Having gone up once counts, so coming back down or reloading (which
    // opens the foundation) doesn't undo it.
    goUp: state.currentLayer === NEXT_LAYER || hasNextLayerCard || connected,
    connect: connected,
    finish: false,
  }
  const current = STEP_IDS.find(id => !done[id]) ?? 'finish'
  const completed = STEP_IDS.filter(id => id !== 'finish' && done[id]).length
  return { done, current, completed }
}

interface Positioned { layer: number; type: string; positionX: number; positionY: number }

const GAP = 40
/** Roughly a card's height plus a gap: how far above its anchor a card on the next layer goes. */
const LAYER_RISE = 200

/**
 * Where a card the guide adds for the user goes: to the right of the
 * rightmost card already on its layer; or, on an empty layer above the
 * foundation, just above the first user need; or at the origin.
 */
export function guideCardPosition(entities: Iterable<Positioned>, layer: number): { x: number; y: number } {
  const all = Array.from(entities)
  const sameLayer = all.filter(e => e.layer === layer)
  if (sameLayer.length > 0) {
    const rightmost = sameLayer.reduce((a, b) => (b.positionX > a.positionX ? b : a))
    return { x: rightmost.positionX + CARD_WIDTH + GAP, y: rightmost.positionY }
  }
  const anchor = all.find(e => e.layer === layer - 1 && e.type === USER_NEED_TYPE)
    ?? all.find(e => e.layer === layer - 1)
  if (anchor) return { x: anchor.positionX, y: anchor.positionY - LAYER_RISE }
  return { x: 80, y: 80 }
}
