import { describe, it, expect } from 'vitest'
import type { EntityWithRelations } from '@/lib/types'
import { dragGroup, dragOffset, dragMoves, displayedPosition, snapDragPosition, offsetPoint } from './drag'
import { ENTITY_WIDTH } from './geometry'

function at(id: string, x: number, y: number): EntityWithRelations {
  return { id, positionX: x, positionY: y } as EntityWithRelations
}

const a = at('a', 0, 0)
const b = at('b', 300, 50)
const c = at('c', 600, 400)
const entities = new Map([a, b, c].map(e => [e.id, e]))

describe('dragGroup', () => {
  it('moves the whole selection when the dragged card is selected', () => {
    const g = dragGroup('a', new Set(['a', 'b']), entities)!
    expect([...g.ids].sort()).toEqual(['a', 'b'])
    expect(g.leadId).toBe('a')
    expect(g.starts.get('b')).toEqual({ x: 300, y: 50 })
  })

  it('moves only the dragged card when it is not selected', () => {
    const g = dragGroup('c', new Set(['a', 'b']), entities)!
    expect([...g.ids]).toEqual(['c'])
  })

  it('skips selected ids that no longer exist, and fails for a missing lead', () => {
    expect([...dragGroup('a', new Set(['a', 'gone']), entities)!.ids]).toEqual(['a'])
    expect(dragGroup('gone', new Set(), entities)).toBeNull()
  })
})

describe('offsets and moves', () => {
  const g = dragGroup('a', new Set(['a', 'b']), entities)!

  it('offset is the lead card displacement', () => {
    expect(dragOffset(g, { x: 15, y: -5 })).toEqual({ x: 15, y: -5 })
  })

  it('every card in the group moves by the same offset', () => {
    expect(dragMoves(g, { x: 15, y: -5 })).toEqual([
      { id: 'a', from: { x: 0, y: 0 }, to: { x: 15, y: -5 } },
      { id: 'b', from: { x: 300, y: 50 }, to: { x: 315, y: 45 } },
    ])
  })

  it('displayedPosition offsets only cards in the drag', () => {
    const drag = { ids: g.ids, offset: { x: 10, y: 20 } }
    expect(displayedPosition(b, drag)).toMatchObject({ positionX: 310, positionY: 70 })
    expect(displayedPosition(c, drag)).toBe(c)
    expect(displayedPosition(b, null)).toBe(b)
    expect(offsetPoint({ x: 1, y: 2 }, null)).toEqual({ x: 1, y: 2 })
  })
})

describe('snapDragPosition', () => {
  const g = dragGroup('a', new Set(['a', 'b']), entities)!

  it('snaps to the grid first', () => {
    const r = snapDragPosition(g, a, { x: 23, y: 38 }, { grid: 20, alignDistance: null, others: [] })
    expect(r.snappedPosition).toEqual({ x: 20, y: 40 })
    expect(r.guides).toEqual([])
  })

  it('aligns with cards outside the drag group only', () => {
    // b is in the group: aligning with its stale position would be wrong
    const nearB = { x: 303, y: 500 }
    expect(snapDragPosition(g, a, nearB, { grid: null, alignDistance: 10, others: [a, b, c] }).snappedPosition)
      .toEqual(nearB)
    // c is not: left edges align
    const nearC = { x: 604, y: 900 }
    const r = snapDragPosition(g, a, nearC, { grid: null, alignDistance: 10, others: [a, b, c] })
    expect(r.snappedPosition.x).toBe(600)
    expect(r.guides[0]).toMatchObject({ type: 'vertical', position: 600 })
  })

  it('aligns right edge to left edge', () => {
    const r = snapDragPosition(g, a, { x: 600 - ENTITY_WIDTH - 3, y: 900 }, { grid: null, alignDistance: 10, others: [c] })
    expect(r.snappedPosition.x).toBe(600 - ENTITY_WIDTH)
  })
})
