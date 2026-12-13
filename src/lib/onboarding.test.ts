import { describe, it, expect } from 'vitest'
import {
  guideProgress, guideCardPosition, FOUNDATION_LAYER, NEXT_LAYER,
  USER_NEED_TYPE, OBJECTIVE_TYPE, SPEC_TYPE,
} from './onboarding'
import { CARD_WIDTH } from './canvas/cardLayout'

const e = (id: string, layer: number, type = 'note', positionX = 0, positionY = 0) =>
  ({ id, layer, type, positionX, positionY })
const c = (fromEntityId: string, toEntityId: string) => ({ fromEntityId, toEntityId })

describe('foundation layer', () => {
  it('is where user needs live, with the next layer directly above', () => {
    expect(FOUNDATION_LAYER).toBe(1)
    expect(NEXT_LAYER).toBe(2)
  })
})

describe('guideProgress', () => {
  it('starts at the foundation on an empty map', () => {
    const p = guideProgress({ entities: [], connections: [], currentLayer: FOUNDATION_LAYER })
    expect(p.current).toBe('foundation')
    expect(p.completed).toBe(0)
    expect(Object.values(p.done).every(d => !d)).toBe(true)
  })

  it('a sticky on the foundation completes the first step only', () => {
    const p = guideProgress({ entities: [e('a', 1)], connections: [], currentLayer: 1 })
    expect(p.done.foundation).toBe(true)
    expect(p.current).toBe('userNeed')
  })

  it('a card on another layer does not count as the foundation', () => {
    const p = guideProgress({ entities: [e('a', 3, 'interaction_spec')], connections: [], currentLayer: 1 })
    expect(p.done.foundation).toBe(false)
  })

  it('a user need on the foundation completes the first two steps', () => {
    const p = guideProgress({ entities: [e('a', 1, USER_NEED_TYPE)], connections: [], currentLayer: 1 })
    expect(p.done.foundation && p.done.userNeed).toBe(true)
    expect(p.current).toBe('objective')
  })

  it('an objective before a need leaves the need as the current step', () => {
    const p = guideProgress({ entities: [e('a', 1, OBJECTIVE_TYPE)], connections: [], currentLayer: 1 })
    expect(p.done.objective).toBe(true)
    expect(p.current).toBe('userNeed')
  })

  it('going up a layer completes goUp, and it stays done once a card is there', () => {
    const entities = [e('a', 1, USER_NEED_TYPE), e('b', 1, OBJECTIVE_TYPE)]
    expect(guideProgress({ entities, connections: [], currentLayer: 1 }).current).toBe('goUp')
    expect(guideProgress({ entities, connections: [], currentLayer: 2 }).current).toBe('connect')
    // Back on the foundation (e.g. after a reload) with a spec already added
    const withSpec = [...entities, e('s', 2, SPEC_TYPE)]
    expect(guideProgress({ entities: withSpec, connections: [], currentLayer: 1 }).current).toBe('connect')
  })

  it('connect needs a link between the foundation and the next layer, in either direction', () => {
    const entities = [e('a', 1, USER_NEED_TYPE), e('b', 1, OBJECTIVE_TYPE), e('s', 2, SPEC_TYPE), e('t', 2, SPEC_TYPE)]
    const sameLayer = guideProgress({ entities, connections: [c('s', 't'), c('a', 'b')], currentLayer: 2 })
    expect(sameLayer.done.connect).toBe(false)
    const down = guideProgress({ entities, connections: [c('s', 'a')], currentLayer: 2 })
    expect(down.done.connect).toBe(true)
    const up = guideProgress({ entities, connections: [c('a', 's')], currentLayer: 2 })
    expect(up.done.connect).toBe(true)
  })

  it('ignores connections to entities that are not loaded', () => {
    const p = guideProgress({ entities: [e('s', 2)], connections: [c('s', 'gone')], currentLayer: 2 })
    expect(p.done.connect).toBe(false)
  })

  it('reaches finish when every other step is done, and finish never completes itself', () => {
    const entities = [e('a', 1, USER_NEED_TYPE), e('b', 1, OBJECTIVE_TYPE), e('s', 2, SPEC_TYPE)]
    const p = guideProgress({ entities, connections: [c('s', 'a')], currentLayer: 1 })
    expect(p.current).toBe('finish')
    expect(p.done.finish).toBe(false)
    expect(p.completed).toBe(5)
  })

  it('accepts Map iterables like the entity store', () => {
    const entities = new Map([['a', e('a', 1, USER_NEED_TYPE)]])
    const connections = new Map<string, ReturnType<typeof c>>()
    expect(guideProgress({ entities: entities.values(), connections: connections.values(), currentLayer: 1 }).current)
      .toBe('objective')
  })
})

describe('guideCardPosition', () => {
  it('uses the origin on an empty map', () => {
    expect(guideCardPosition([], 1)).toEqual({ x: 80, y: 80 })
  })

  it('goes to the right of the rightmost card on the same layer', () => {
    const p = guideCardPosition([e('a', 1, 'note', 100, 50), e('b', 1, 'note', 400, 90), e('x', 2, 'note', 900, 0)], 1)
    expect(p).toEqual({ x: 400 + CARD_WIDTH + 40, y: 90 })
  })

  it('on an empty layer, goes above the user need on the layer below', () => {
    const p = guideCardPosition([e('o', 1, OBJECTIVE_TYPE, 0, 0), e('n', 1, USER_NEED_TYPE, 300, 400)], 2)
    expect(p).toEqual({ x: 300, y: 200 })
  })

  it('falls back to any card on the layer below', () => {
    expect(guideCardPosition([e('o', 1, OBJECTIVE_TYPE, 10, 300)], 2)).toEqual({ x: 10, y: 100 })
  })
})
