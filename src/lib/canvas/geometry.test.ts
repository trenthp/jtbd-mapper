import { describe, it, expect } from 'vitest'
import type { EntityWithRelations } from '@/lib/types'
import {
  findFreeSpot,
  ENTITY_WIDTH,
  ENTITY_HEIGHT,
  entityHeight,
  entityCenter,
  getConnectionPointPosition,
  entitiesIntersectingRect,
  calculateSnapping,
  fitToEntities,
  stageToWorld,
  worldToStage,
  snapToGrid,
  visibleWorldRect,
  gridLines,
  clientToWorld,
  connectionSides,
  connectionRoute,
  entityBox,
  pointBox,
  routePoints,
  routePointAt,
  routeDirectionAt,
  sideMidpoint,
  type Box,
} from './geometry'

function at(id: string, x: number, y: number): EntityWithRelations {
  // Only position and id are read by the geometry helpers
  return { id, positionX: x, positionY: y } as EntityWithRelations
}

describe('entityCenter / getConnectionPointPosition', () => {
  const e = at('e', 100, 200)

  it('centre is offset by half the entity size', () => {
    expect(entityCenter(e)).toEqual({ x: 100 + ENTITY_WIDTH / 2, y: 200 + ENTITY_HEIGHT / 2 })
  })

  it('anchors sit on the edge midpoints', () => {
    const W = ENTITY_WIDTH, H = ENTITY_HEIGHT
    expect(getConnectionPointPosition(e, 'left')).toEqual({ x: 100, y: 200 + H / 2 })
    expect(getConnectionPointPosition(e, 'right')).toEqual({ x: 100 + W, y: 200 + H / 2 })
    expect(getConnectionPointPosition(e, 'top')).toEqual({ x: 100 + W / 2, y: 200 })
    expect(getConnectionPointPosition(e, 'bottom')).toEqual({ x: 100 + W / 2, y: 200 + H })
  })

  it('unknown anchor falls back to the centre', () => {
    expect(getConnectionPointPosition(e, 'weird')).toEqual(entityCenter(e))
  })

  it('anchors follow the card height when its text is long', () => {
    const tall = { ...at('t', 100, 200), title: 'A title', description: 'A long description. '.repeat(20) }
    const h = entityHeight(tall)
    expect(h).toBeGreaterThan(ENTITY_HEIGHT)
    expect(getConnectionPointPosition(tall, 'bottom')).toEqual({ x: 100 + ENTITY_WIDTH / 2, y: 200 + h })
    expect(entityCenter(tall).y).toBe(200 + h / 2)
  })
})

describe('entitiesIntersectingRect', () => {
  const a = at('a', 0, 0)
  const b = at('b', 1000, 1000)
  const c = at('c', 150, 50) // overlaps a's right half

  it('selects entities whose box overlaps the rectangle, in either drag direction', () => {
    expect(entitiesIntersectingRect([a, b, c], { x: 10, y: 10 }, { x: 180, y: 60 }).sort()).toEqual(['a', 'c'])
    expect(entitiesIntersectingRect([a, b, c], { x: 180, y: 60 }, { x: 10, y: 10 }).sort()).toEqual(['a', 'c'])
  })

  it('does not select entities that merely touch the edge', () => {
    // rectangle ends exactly where a begins
    expect(entitiesIntersectingRect([a], { x: -50, y: -50 }, { x: 0, y: 0 })).toEqual([])
  })

  it('a zero-size rectangle selects nothing', () => {
    expect(entitiesIntersectingRect([a], { x: 10, y: 10 }, { x: 10, y: 10 })).toEqual([])
  })
})

describe('calculateSnapping', () => {
  const anchor = at('anchor', 400, 400)

  it('returns the input unchanged with no neighbours', () => {
    const r = calculateSnapping({ x: 13, y: 17 }, [], 10)
    expect(r.snappedPosition).toEqual({ x: 13, y: 17 })
    expect(r.guides).toEqual([])
  })

  it('snaps left edge to a neighbour left edge within the snap distance', () => {
    const r = calculateSnapping({ x: 406, y: 100 }, [anchor], 10)
    expect(r.snappedPosition.x).toBe(400)
    expect(r.snappedPosition.y).toBe(100)
    expect(r.guides).toEqual([{ id: 'guide-0', type: 'vertical', position: 400, entities: ['anchor'] }])
  })

  it('does not snap outside the snap distance', () => {
    const r = calculateSnapping({ x: 420, y: 100 }, [anchor], 10)
    expect(r.snappedPosition).toEqual({ x: 420, y: 100 })
    expect(r.guides).toEqual([])
  })

  it('snaps centres and edge-to-opposite-edge on both axes', () => {
    // centre-x aligned and top-to-bottom
    const bottom = 400 + ENTITY_HEIGHT
    const r = calculateSnapping({ x: 400 + 3, y: bottom - 4 }, [anchor], 10)
    expect(r.snappedPosition).toEqual({ x: 400, y: bottom })
    expect(r.guides.map(g => g.type).sort()).toEqual(['horizontal', 'vertical'])
  })

  it('uses the dragged card\'s own height for bottom and centre snapping', () => {
    // a 200-high dragged card snaps its bottom to the anchor's bottom
    const bottom = 400 + ENTITY_HEIGHT
    const r = calculateSnapping({ x: 100 - ENTITY_WIDTH * 2, y: bottom - 200 + 3 }, [anchor], 10, 200)
    expect(r.snappedPosition.y).toBe(bottom - 200)
    expect(r.guides).toEqual([{ id: 'guide-0', type: 'horizontal', position: bottom, entities: ['anchor'] }])
  })

  it('the nearest neighbour wins on each axis and only one guide per axis is emitted', () => {
    const other = at('other', 405, 800)
    // 402 is 2 from anchor (400) and 3 from other (405): anchor wins even though other is later
    const r = calculateSnapping({ x: 402, y: 100 }, [anchor, other], 10)
    expect(r.snappedPosition.x).toBe(400)
    expect(r.guides).toEqual([{ id: 'guide-0', type: 'vertical', position: 400, entities: ['anchor'] }])

    // 404 is 4 from anchor and 1 from other: other wins
    expect(calculateSnapping({ x: 404, y: 100 }, [anchor, other], 10).snappedPosition.x).toBe(405)
  })
})

describe('fitToEntities', () => {
  it('returns null for no entities', () => {
    expect(fitToEntities([], 800, 600)).toBeNull()
  })

  it('never zooms in beyond 1x and centres the content', () => {
    const fit = fitToEntities([at('a', 0, 0)], 800, 600)!
    expect(fit.scale).toBe(1)
    expect(fit.x).toBe(400)
    expect(fit.y).toBe(300)
  })

  it('zooms out to fit wide content', () => {
    const fit = fitToEntities([at('a', 0, 0), at('b', 4000, 0)], 800, 600)!
    expect(fit.scale).toBeLessThan(1)
    expect(fit.scale).toBeCloseTo(800 / 4400)
  })
})

describe('stageToWorld / worldToStage', () => {
  const stage = { x: () => 100, y: () => 50, scaleX: () => 2, scaleY: () => 2 } as unknown as import('konva').default.Stage

  it('are inverses', () => {
    const world = { x: 30, y: -10 }
    expect(stageToWorld(stage, worldToStage(stage, world))).toEqual(world)
    expect(stageToWorld(stage, { x: 100, y: 50 })).toEqual({ x: 0, y: 0 })
  })
})

describe('grid and coordinate helpers', () => {
  it('snapToGrid rounds to the nearest intersection', () => {
    expect(snapToGrid({ x: 29, y: -11 }, 20)).toEqual({ x: 20, y: -20 })
  })

  it('visibleWorldRect inverts the stage transform', () => {
    expect(visibleWorldRect({ x: -100, y: 50, scale: 2 }, 400, 300)).toEqual({ left: 50, top: -25, right: 250, bottom: 125 })
  })

  it('gridLines covers the rect at the grid size', () => {
    const { step, xs, ys } = gridLines({ left: -5, top: 0, right: 45, bottom: 20 }, 20, 1)
    expect(step).toBe(20)
    expect(xs).toEqual([-20, 0, 20, 40])
    expect(ys).toEqual([0, 20])
  })

  it('gridLines thins out when zoomed out, keeping the count bounded', () => {
    const { step, xs } = gridLines({ left: 0, top: 0, right: 10000, bottom: 10000 }, 20, 0.1)
    expect(step * 0.1).toBeGreaterThanOrEqual(8)
    expect(xs.length).toBeLessThan(200)
  })

  it('clientToWorld subtracts the container origin then inverts the transform', () => {
    expect(clientToWorld({ x: 210, y: 120 }, { x: 10, y: 20 }, { x: 100, y: 0, scale: 2 })).toEqual({ x: 50, y: 50 })
  })
})

describe('connection routing', () => {
  const box = (x: number, y: number, width = 240, height = 100): Box => ({ x, y, width, height })
  const a = box(0, 0)

  it('side by side: right edge to left edge, either way round', () => {
    expect(connectionSides(a, box(300, 0))).toEqual({ from: 'right', to: 'left' })
    expect(connectionSides(a, box(-300, 20))).toEqual({ from: 'left', to: 'right' })
  })

  it('stacked: bottom to top going down, top to bottom going up', () => {
    expect(connectionSides(a, box(0, 200))).toEqual({ from: 'bottom', to: 'top' })
    expect(connectionSides(a, box(30, -200))).toEqual({ from: 'top', to: 'bottom' })
  })

  it('diagonal: the larger gap decides, even though cards are wider than tall', () => {
    // 60 apart horizontally, 200 apart vertically: vertical
    expect(connectionSides(a, box(300, 300))).toEqual({ from: 'bottom', to: 'top' })
    // 260 apart horizontally, 50 apart vertically: horizontal
    expect(connectionSides(a, box(500, 150))).toEqual({ from: 'right', to: 'left' })
  })

  it('never doubles back: the start leaves towards the other card and the end enters facing it', () => {
    const cases: Box[] = [box(300, 0), box(-300, 0), box(0, 200), box(0, -200), box(400, 400), box(-400, -380), box(260, 30)]
    for (const b of cases) {
      const r = connectionRoute(a, b)
      const dx = r.to.x - r.from.x, dy = r.to.y - r.from.y
      const d0 = routeDirectionAt(r, 0)
      const d1 = routeDirectionAt(r, 1)
      // Both ends travel in the general direction of the other end
      expect(d0.x * dx + d0.y * dy).toBeGreaterThan(0)
      expect(d1.x * dx + d1.y * dy).toBeGreaterThan(0)
    }
  })

  it('ends sit on side midpoints and the curve starts and ends there', () => {
    const b = box(0, 300, 240, 140)
    const r = connectionRoute(a, b)
    expect(r.from).toEqual({ ...sideMidpoint(a, 'bottom'), side: 'bottom' })
    expect(r.to).toEqual({ ...sideMidpoint(b, 'top'), side: 'top' })
    expect(routePointAt(r, 0)).toEqual({ x: r.from.x, y: r.from.y })
    const end = routePointAt(r, 1)
    expect(end.x).toBeCloseTo(r.to.x)
    expect(end.y).toBeCloseTo(r.to.y)
    expect(routePoints(r)).toEqual([r.from.x, r.from.y, r.c1.x, r.c1.y, r.c2.x, r.c2.y, r.to.x, r.to.y])
  })

  it('controls leave each side at a right angle, reaching half the span within limits', () => {
    const r = connectionRoute(a, box(0, 300))
    // from (120, 100) to (120, 300): span 200, reach 100
    expect(r.c1).toEqual({ x: 120, y: 200 })
    expect(r.c2).toEqual({ x: 120, y: 200 })
    const near = connectionRoute(a, box(250, 0)) // 10 apart: minimum reach
    expect(near.c1.x - near.from.x).toBe(24)
    const far = connectionRoute(a, box(2000, 0)) // far apart: capped
    expect(far.c1.x - far.from.x).toBe(160)
  })

  it('routes to a point (the pointer) with the same rule', () => {
    const r = connectionRoute(a, pointBox({ x: 120, y: 500 }))
    expect(r.from.side).toBe('bottom')
    expect(r.to).toMatchObject({ x: 120, y: 500 })
    const right = connectionRoute(a, pointBox({ x: 600, y: 40 }))
    expect(right.from.side).toBe('right')
  })

  it('entityBox follows the card height', () => {
    const e = { positionX: 10, positionY: 20, title: 'T', description: 'word '.repeat(80) }
    expect(entityBox(e)).toEqual({ x: 10, y: 20, width: ENTITY_WIDTH, height: entityHeight(e) })
  })
})

describe('findFreeSpot', () => {
  const size = { width: 240, height: 104 }
  const overlaps = (p: { x: number; y: number }, b: { x: number; y: number; width: number; height: number }) =>
    p.x < b.x + b.width && b.x < p.x + size.width && p.y < b.y + b.height && b.y < p.y + size.height

  it('keeps the preferred spot when it is clear', () => {
    expect(findFreeSpot({ x: 0, y: 0 }, size, [{ x: 1000, y: 1000, width: 240, height: 104 }])).toEqual({ x: 0, y: 0 })
  })

  it('moves off a card sitting exactly on the preferred spot, staying close', () => {
    const card = { x: 0, y: 0, width: 240, height: 104 }
    const p = findFreeSpot({ x: 0, y: 0 }, size, [card], { gap: 24 })
    expect(overlaps(p, card)).toBe(false)
    expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(300)
  })

  it('respects the gap', () => {
    const card = { x: 0, y: 0, width: 240, height: 104 }
    const p = findFreeSpot({ x: 0, y: 0 }, size, [card], { gap: 24 })
    const clear = p.x >= 240 + 24 || p.x + 240 + 24 <= 0 || p.y >= 104 + 24 || p.y + 104 + 24 <= 0
    expect(clear).toBe(true)
  })

  it('falls back to the preferred spot when nothing is free in range', () => {
    const wall = { x: -5000, y: -5000, width: 10000, height: 10000 }
    expect(findFreeSpot({ x: 0, y: 0 }, size, [wall], { maxRadius: 200 })).toEqual({ x: 0, y: 0 })
  })
})
