// Pure impact-analysis helpers shared by the server (reconciliation.ts) and
// the client (ReviewPanel). No Prisma, no React.
import type { Entity } from '@prisma/client'

/** The subset of a connection needed for graph walks. */
export interface Edge {
  fromEntityId: string
  toEntityId: string
  fromLayer: number
  toLayer: number
}

/** Entity fields whose change counts as a content change (not layout). */
export const TRACKED_FIELDS = ['title', 'description', 'data', 'tags', 'status', 'type'] as const
export type TrackedField = (typeof TRACKED_FIELDS)[number]

export interface FieldDiff {
  changed: TrackedField[]
  oldValues: Record<string, unknown>
  newValues: Record<string, unknown>
}

export function diffTrackedFields(before: Entity, after: Entity): FieldDiff {
  const changed: TrackedField[] = []
  const oldValues: Record<string, unknown> = {}
  const newValues: Record<string, unknown> = {}
  for (const field of TRACKED_FIELDS) {
    if (JSON.stringify(before[field] ?? null) !== JSON.stringify(after[field] ?? null)) {
      changed.push(field)
      oldValues[field] = before[field]
      newValues[field] = after[field]
    }
  }
  return { changed, oldValues, newValues }
}

/**
 * Adjacency of "downward" edges: from an entity to connected entities on a
 * strictly higher layer, regardless of which end the connection was drawn
 * from.
 */
function downwardAdjacency(edges: Edge[]): Map<string, string[]> {
  const next = new Map<string, string[]>()
  const add = (from: string, to: string) => next.set(from, [...(next.get(from) ?? []), to])
  for (const e of edges) {
    if (e.toLayer > e.fromLayer) add(e.fromEntityId, e.toEntityId)
    else if (e.fromLayer > e.toLayer) add(e.toEntityId, e.fromEntityId)
  }
  return next
}

/**
 * IDs reachable from `rootId` by following connections to higher layers,
 * transitively, in breadth-first order (nearest first). Excludes the root.
 * Safe on cycles.
 */
export function downstreamOf(rootId: string, edges: Edge[]): string[] {
  const next = downwardAdjacency(edges)
  const seen = new Set([rootId])
  const order: string[] = []
  const queue = [rootId]
  while (queue.length) {
    const id = queue.shift()!
    for (const n of next.get(id) ?? []) {
      if (!seen.has(n)) {
        seen.add(n)
        order.push(n)
        queue.push(n)
      }
    }
  }
  return order
}

/** IDs directly connected to `id` in either direction, on any layer. */
export function neighboursOf(id: string, edges: Edge[]): string[] {
  const out = new Set<string>()
  for (const e of edges) {
    if (e.fromEntityId === id) out.add(e.toEntityId)
    else if (e.toEntityId === id) out.add(e.fromEntityId)
  }
  out.delete(id)
  return Array.from(out)
}

/**
 * Everything that should be reviewed when `id` is deleted: its direct
 * neighbours (they lose a link, whichever way it pointed) plus everything
 * downstream of it. Direct neighbours come first.
 */
export function deletionImpact(id: string, edges: Edge[]): string[] {
  const direct = neighboursOf(id, edges)
  const seen = new Set(direct)
  const rest = downstreamOf(id, edges).filter(x => !seen.has(x))
  return [...direct, ...rest]
}

/** What `untracedEntityIds` reads from an entity. */
export interface TraceNode {
  id: string
  layer: number
}

/** What `untracedEntityIds` reads from a connection. */
export interface TraceEdge {
  fromEntityId: string
  toEntityId: string
  connectionType: string
}

/** The foundation layer every other layer must trace down to. */
const FOUNDATION = 1

/**
 * IDs of cards above the foundation that nothing connects down to it.
 *
 * A card on layer 2+ is traced when a chain of connections leads from it to
 * any layer-1 card, each step going to a card on the same layer or exactly
 * one layer lower. Connections count in either direction; CONFLICTS_WITH
 * never counts. Layer-1 cards are never untraced. Edges to unknown entities
 * are ignored.
 *
 * Walks once from the whole foundation upwards (a step may go to the same
 * layer or one higher), so it is linear in cards + connections and safe on
 * cycles.
 */
export function untracedEntityIds(entities: Iterable<TraceNode>, connections: Iterable<TraceEdge>): Set<string> {
  const layerOf = new Map<string, number>()
  for (const e of entities) layerOf.set(e.id, e.layer)

  const adjacent = new Map<string, string[]>()
  const link = (a: string, b: string) => {
    const list = adjacent.get(a)
    if (list) list.push(b)
    else adjacent.set(a, [b])
  }
  for (const c of connections) {
    if (c.connectionType === 'CONFLICTS_WITH') continue
    if (!layerOf.has(c.fromEntityId) || !layerOf.has(c.toEntityId)) continue
    link(c.fromEntityId, c.toEntityId)
    link(c.toEntityId, c.fromEntityId)
  }

  const traced = new Set<string>()
  const queue: string[] = []
  layerOf.forEach((layer, id) => {
    if (layer <= FOUNDATION) { traced.add(id); queue.push(id) }
  })
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]
    const layer = layerOf.get(id)!
    for (const next of adjacent.get(id) ?? []) {
      if (traced.has(next)) continue
      const step = layerOf.get(next)! - layer
      // Walking up from the foundation: the reverse of a step that goes down by 0 or 1
      if (step === 0 || step === 1) {
        traced.add(next)
        queue.push(next)
      }
    }
  }

  const untraced = new Set<string>()
  layerOf.forEach((_layer, id) => { if (!traced.has(id)) untraced.add(id) })
  return untraced
}
