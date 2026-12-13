import { describe, it, expect } from 'vitest'
import type { Entity } from '@prisma/client'
import { diffTrackedFields, downstreamOf, neighboursOf, deletionImpact, untracedEntityIds, Edge } from './impact'

// Helpers -------------------------------------------------------------

const layers: Record<string, number> = {}
function edge(from: string, to: string): Edge {
  return { fromEntityId: from, toEntityId: to, fromLayer: layers[from], toLayer: layers[to] }
}
function node(id: string, layer: number) {
  layers[id] = layer
  return id
}

function entity(overrides: Partial<Entity> = {}): Entity {
  return {
    id: 'e1',
    projectId: 'p1',
    type: 'user_job',
    layer: 1,
    title: 'Job',
    description: null,
    data: { a: 1 },
    positionX: 0,
    positionY: 0,
    tags: [],
    status: 'ACTIVE',
    version: 1,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...overrides,
  }
}

// diffTrackedFields ----------------------------------------------------

describe('diffTrackedFields', () => {
  it('reports no change for identical entities', () => {
    const e = entity()
    expect(diffTrackedFields(e, { ...e }).changed).toEqual([])
  })

  it('ignores position, version and timestamps', () => {
    const before = entity()
    const after = entity({ positionX: 500, positionY: 20, version: 3, updatedAt: new Date(99) })
    expect(diffTrackedFields(before, after).changed).toEqual([])
  })

  it('reports each changed tracked field with old and new values', () => {
    const before = entity({ title: 'A', description: null })
    const after = entity({ title: 'B', description: 'now set' })
    const diff = diffTrackedFields(before, after)
    expect(diff.changed).toEqual(['title', 'description'])
    expect(diff.oldValues).toEqual({ title: 'A', description: null })
    expect(diff.newValues).toEqual({ title: 'B', description: 'now set' })
  })

  it('compares JSON columns structurally', () => {
    const before = entity({ data: { steps: ['a', 'b'] } })
    const same = entity({ data: { steps: ['a', 'b'] } })
    const different = entity({ data: { steps: ['a'] } })
    expect(diffTrackedFields(before, same).changed).toEqual([])
    expect(diffTrackedFields(before, different).changed).toEqual(['data'])
  })
})

// Graph walks ----------------------------------------------------------

describe('downstreamOf', () => {
  // L1: job            L2: spec, spec2       L3: flow        L4: screen
  const job = node('job', 1)
  const spec = node('spec', 2)
  const spec2 = node('spec2', 2)
  const flow = node('flow', 3)
  const screen = node('screen', 4)
  const other = node('other', 1)

  it('follows connections to higher layers transitively, nearest first', () => {
    const edges = [edge(job, spec), edge(spec, flow), edge(flow, screen)]
    expect(downstreamOf(job, edges)).toEqual([spec, flow, screen])
    expect(downstreamOf(flow, edges)).toEqual([screen])
    expect(downstreamOf(screen, edges)).toEqual([])
  })

  it('treats a connection drawn upward as a downward edge for the other end', () => {
    // User dragged from the spec to the job (DERIVES_FROM style)
    const edges = [edge(spec, job)]
    expect(downstreamOf(job, edges)).toEqual([spec])
    expect(downstreamOf(spec, edges)).toEqual([])
  })

  it('does not follow same-layer connections', () => {
    const edges = [edge(job, other), edge(spec, spec2)]
    expect(downstreamOf(job, edges)).toEqual([])
    expect(downstreamOf(spec, edges)).toEqual([])
  })

  it('does not walk upward', () => {
    const edges = [edge(job, spec), edge(spec, flow)]
    expect(downstreamOf(spec, edges)).toEqual([flow])
  })

  it('visits diamonds once and terminates on cycles', () => {
    // job -> spec -> flow, job -> spec2 -> flow, plus a nonsense upward edge flow -> job
    const edges = [edge(job, spec), edge(job, spec2), edge(spec, flow), edge(spec2, flow), edge(flow, job)]
    const result = downstreamOf(job, edges)
    expect(result.sort()).toEqual([flow, spec, spec2].sort())
    expect(new Set(result).size).toBe(result.length)
  })

  it('returns empty for an unknown or isolated id', () => {
    expect(downstreamOf('nope', [edge(job, spec)])).toEqual([])
  })
})

describe('neighboursOf', () => {
  const a = node('a', 1), b = node('b', 1), c = node('c', 2), d = node('d', 3)

  it('returns both ends regardless of direction and layer, without duplicates', () => {
    const edges = [edge(a, b), edge(c, a), edge(a, c), edge(c, d)]
    expect(neighboursOf(a, edges).sort()).toEqual([b, c])
    expect(neighboursOf(d, edges)).toEqual([c])
  })
})

describe('deletionImpact', () => {
  const job = node('job', 1), peer = node('peer', 1), spec = node('spec', 2), flow = node('flow', 3), up = node('up', 1)

  it('includes direct neighbours on any layer first, then the transitive downstream set', () => {
    // peer (same layer) — job — spec — flow, and a same-layer link from up to job
    const edges = [edge(job, peer), edge(job, spec), edge(spec, flow), edge(up, job)]
    const result = deletionImpact(job, edges)
    expect(result.slice(0, 3).sort()).toEqual([peer, spec, up].sort())
    expect(result[3]).toBe(flow)
    expect(new Set(result).size).toBe(4)
  })

  it('is empty for an isolated entity', () => {
    expect(deletionImpact(job, [edge(spec, flow)])).toEqual([])
  })
})

describe('untracedEntityIds', () => {
  const n = (id: string, layer: number) => ({ id, layer })
  const c = (from: string, to: string, type = 'SUPPORTS') => ({ fromEntityId: from, toEntityId: to, connectionType: type })
  const sorted = (s: Set<string>) => Array.from(s).sort()

  it('empty graph: nothing is untraced', () => {
    expect(untracedEntityIds([], []).size).toBe(0)
  })

  it('layer-1 cards are never untraced, even alone', () => {
    expect(untracedEntityIds([n('a', 1), n('b', 1)], []).size).toBe(0)
  })

  it('an unconnected card above the foundation is untraced', () => {
    expect(sorted(untracedEntityIds([n('a', 1), n('s', 2), n('i', 3), n('u', 4)], []))).toEqual(['i', 's', 'u'])
  })

  it('a direct connection down to layer 1 traces, in either direction', () => {
    expect(untracedEntityIds([n('a', 1), n('s', 2)], [c('s', 'a')]).size).toBe(0)
    expect(untracedEntityIds([n('a', 1), n('s', 2)], [c('a', 's')]).size).toBe(0)
  })

  it('chains through same-layer hops', () => {
    const entities = [n('a', 1), n('s1', 2), n('s2', 2), n('s3', 2)]
    expect(untracedEntityIds(entities, [c('s3', 's2'), c('s2', 's1'), c('s1', 'a')]).size).toBe(0)
  })

  it('multi-layer chains: 4 → 3 → 2 → 1 traces every card', () => {
    const entities = [n('a', 1), n('s', 2), n('i', 3), n('u', 4)]
    expect(untracedEntityIds(entities, [c('u', 'i'), c('i', 's'), c('s', 'a')]).size).toBe(0)
  })

  it('a break anywhere in the chain leaves everything above it untraced', () => {
    const entities = [n('a', 1), n('s', 2), n('i', 3), n('u', 4)]
    expect(sorted(untracedEntityIds(entities, [c('u', 'i'), c('i', 's')]))).toEqual(['i', 's', 'u'])
  })

  it('a chain may not step up a layer on the way down', () => {
    // s2 → i → s1 → a: s2's only route climbs to layer 3 first
    const entities = [n('a', 1), n('s1', 2), n('s2', 2), n('i', 3)]
    const untraced = untracedEntityIds(entities, [c('s2', 'i'), c('i', 's1'), c('s1', 'a')])
    expect(sorted(untraced)).toEqual(['s2'])
  })

  it('a connection to another untraced card on the layer below does not trace', () => {
    const entities = [n('a', 1), n('s', 2), n('i', 3)]
    expect(sorted(untracedEntityIds(entities, [c('i', 's')]))).toEqual(['i', 's'])
  })

  it('CONFLICTS_WITH does not count as tracing', () => {
    const entities = [n('a', 1), n('s', 2), n('s2', 2)]
    expect(sorted(untracedEntityIds(entities, [c('s', 'a', 'CONFLICTS_WITH')]))).toEqual(['s', 's2'])
    // nor as a same-layer hop
    expect(sorted(untracedEntityIds(entities, [c('s', 'a'), c('s2', 's', 'CONFLICTS_WITH')]))).toEqual(['s2'])
  })

  it('every other connection type traces', () => {
    for (const type of ['SUPPORTS', 'DERIVES_FROM', 'INFORMS']) {
      expect(untracedEntityIds([n('a', 1), n('s', 2)], [c('s', 'a', type)]).size).toBe(0)
    }
  })

  it('is safe on cycles, traced or not', () => {
    const entities = [n('a', 1), n('s1', 2), n('s2', 2), n('s3', 2), n('i1', 3), n('i2', 3)]
    const cycle = [c('s1', 's2'), c('s2', 's3'), c('s3', 's1'), c('i1', 'i2'), c('i2', 'i1')]
    expect(sorted(untracedEntityIds(entities, cycle))).toEqual(['i1', 'i2', 's1', 's2', 's3'])
    const tracedCycle = [...cycle, c('s2', 'a'), c('i2', 's3')]
    expect(untracedEntityIds(entities, tracedCycle).size).toBe(0)
  })

  it('ignores connections to cards that are not in the set', () => {
    expect(sorted(untracedEntityIds([n('s', 2)], [c('s', 'gone')]))).toEqual(['s'])
  })

  it('a layer-3 card cannot trace straight to layer 1', () => {
    // Not a valid connection on the server, but the walk must not accept it either
    expect(sorted(untracedEntityIds([n('a', 1), n('i', 3)], [c('i', 'a')]))).toEqual(['i'])
  })
})
