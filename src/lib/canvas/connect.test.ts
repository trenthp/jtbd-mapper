import { describe, it, expect } from 'vitest'
import {
  layersConnectable, areConnected, connectBlocker, validConnectTargets, inPaintOrder,
  cardAt, anchors, nearestAnchor, previewRoute, localAnchors,
} from './connect'
import { ENTITY_WIDTH, ENTITY_HEIGHT } from './geometry'

function card(id: string, layer: number, x = 0, y = 0) {
  return { id, layer, positionX: x, positionY: y, title: id, description: '' }
}

const a1 = card('a1', 1)
const b1 = card('b1', 1, 300)
const c2 = card('c2', 2, 0, 300)
const d3 = card('d3', 3, 0, 600)
const e4 = card('e4', 4)
const all = [a1, b1, c2, d3, e4]

describe('connect validity (mirrors the server layer rule)', () => {
  it('same or adjacent layers only', () => {
    expect(layersConnectable(1, 1)).toBe(true)
    expect(layersConnectable(2, 1)).toBe(true)
    expect(layersConnectable(1, 3)).toBe(false)
  })

  it('treats either direction as already connected', () => {
    const conns = [{ fromEntityId: 'a1', toEntityId: 'c2' }]
    expect(areConnected('a1', 'c2', conns)).toBe(true)
    expect(areConnected('c2', 'a1', conns)).toBe(true)
    expect(areConnected('a1', 'b1', conns)).toBe(false)
  })

  it('explains why a target is blocked', () => {
    const conns = [{ fromEntityId: 'c2', toEntityId: 'a1' }]
    expect(connectBlocker(a1, a1, conns)).toBe('same-card')
    expect(connectBlocker(a1, d3, conns)).toBe('layer-distance')
    expect(connectBlocker(a1, c2, conns)).toBe('already-connected')
    expect(connectBlocker(a1, b1, conns)).toBeNull()
  })

  it('valid targets: other cards on same/adjacent layers, not yet connected', () => {
    expect(validConnectTargets('c2', all, [])).toEqual(new Set(['a1', 'b1', 'd3']))
    expect(validConnectTargets('c2', all, [{ fromEntityId: 'd3', toEntityId: 'c2' }])).toEqual(new Set(['a1', 'b1']))
    expect(validConnectTargets('a1', all, [])).toEqual(new Set(['b1', 'c2']))
    expect(validConnectTargets('missing', all, []).size).toBe(0)
  })
})

describe('hit-testing', () => {
  it('paint order puts farther layers first and the current layer last', () => {
    expect(inPaintOrder([a1, c2, d3, b1], 2).map(c => c.id)).toEqual(['a1', 'd3', 'b1', 'c2'])
  })

  it('cardAt finds the topmost card containing the point', () => {
    const under = card('under', 2, 0, 0)
    const over = card('over', 1, 100, 0)
    const order = [under, over]
    expect(cardAt({ x: 150, y: 10 }, order)?.id).toBe('over')
    expect(cardAt({ x: 50, y: 10 }, order)?.id).toBe('under')
    expect(cardAt({ x: 50, y: ENTITY_HEIGHT + 5 }, order)).toBeNull()
  })

  it('pad grows the hit box (for fingers)', () => {
    expect(cardAt({ x: -8, y: 10 }, [a1])).toBeNull()
    expect(cardAt({ x: -8, y: 10 }, [a1], 12)?.id).toBe('a1')
  })

  it('uses each card’s own height', () => {
    const tall = { ...card('tall', 1), description: 'A long description. '.repeat(30) }
    expect(cardAt({ x: 10, y: ENTITY_HEIGHT + 20 }, [tall])?.id).toBe('tall')
  })
})

describe('anchors and the preview line', () => {
  it('local anchors are the edge midpoints', () => {
    expect(localAnchors(200, 100)).toEqual([
      { side: 'left', x: 0, y: 50 },
      { side: 'right', x: 200, y: 50 },
      { side: 'top', x: 100, y: 0 },
      { side: 'bottom', x: 100, y: 100 },
    ])
  })

  it('world anchors are offset by the card position', () => {
    expect(anchors(b1)[0]).toEqual({ side: 'left', x: 300, y: ENTITY_HEIGHT / 2 })
  })

  it('nearestAnchor picks the side facing the point', () => {
    expect(nearestAnchor(a1, { x: 1000, y: 50 }).side).toBe('right')
    expect(nearestAnchor(a1, { x: -500, y: 50 }).side).toBe('left')
    expect(nearestAnchor(a1, { x: 100, y: 900 }).side).toBe('bottom')
  })

  it('the preview runs from the source side facing the pointer to the pointer', () => {
    const { from, to } = previewRoute(a1, { x: 800, y: 60 }, null)
    expect(from).toEqual({ side: 'right', x: ENTITY_WIDTH, y: ENTITY_HEIGHT / 2 })
    expect(to).toMatchObject({ x: 800, y: 60 })
  })

  it('the preview leaves from the bottom when the pointer is well below', () => {
    const { from, to } = previewRoute(a1, { x: 150, y: 700 }, null)
    expect(from).toEqual({ side: 'bottom', x: ENTITY_WIDTH / 2, y: ENTITY_HEIGHT })
    expect(to).toMatchObject({ x: 150, y: 700 })
  })

  it('over a target, the preview ends on the target side facing the source', () => {
    const { from, to } = previewRoute(a1, { x: 350, y: 30 }, b1)
    expect(to).toEqual({ side: 'left', x: 300, y: ENTITY_HEIGHT / 2 })
    expect(from).toEqual({ side: 'right', x: ENTITY_WIDTH, y: ENTITY_HEIGHT / 2 })
    // A target on the next layer up, directly above: top to bottom
    const up = previewRoute(c2, { x: 0, y: 0 }, a1)
    expect(up.from.side).toBe('top')
    expect(up.to.side).toBe('bottom')
  })
})
