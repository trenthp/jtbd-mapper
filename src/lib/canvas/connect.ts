// Pure helpers for making a connection on the canvas: which cards a source
// may connect to, hit-testing cards under the pointer, and the anchors the
// preview curve follows. No React, no stores.
//
// The layer rule mirrors the server (lib/api/connections.ts): a connection
// joins cards on the same or adjacent layers. The client is a little
// stricter about duplicates: a pair already connected in either direction
// isn't offered again.
import {
  ENTITY_WIDTH, entityHeight, entityBox, pointBox, connectionRoute, Point, Positioned, type ConnectionRoute,
} from './geometry'

export interface ConnectableEntity extends Positioned {
  id: string
  layer: number
}

export interface ConnectionEnds {
  fromEntityId: string
  toEntityId: string
}

export type ConnectBlocker = 'same-card' | 'layer-distance' | 'already-connected'

/** Same or adjacent layer: the only pairs the server accepts. */
export function layersConnectable(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1
}

export function areConnected(a: string, b: string, connections: Iterable<ConnectionEnds>): boolean {
  for (const c of connections) {
    if ((c.fromEntityId === a && c.toEntityId === b) || (c.fromEntityId === b && c.toEntityId === a)) return true
  }
  return false
}

/** Why `target` can't be connected from `source`, or null if it can. */
export function connectBlocker(
  source: ConnectableEntity,
  target: ConnectableEntity,
  connections: Iterable<ConnectionEnds>
): ConnectBlocker | null {
  if (source.id === target.id) return 'same-card'
  if (!layersConnectable(source.layer, target.layer)) return 'layer-distance'
  if (areConnected(source.id, target.id, connections)) return 'already-connected'
  return null
}

export const CONNECT_BLOCKER_MESSAGES: Record<ConnectBlocker, string> = {
  'same-card': 'A card can’t connect to itself',
  'layer-distance': 'Only cards on the same or a neighbouring layer can connect',
  'already-connected': 'Those cards are already connected',
}

/** Ids of every card `sourceId` may connect to. */
export function validConnectTargets(
  sourceId: string,
  entities: Iterable<ConnectableEntity>,
  connections: Iterable<ConnectionEnds>
): Set<string> {
  const all = Array.from(entities)
  const source = all.find(e => e.id === sourceId)
  const targets = new Set<string>()
  if (!source) return targets
  // Index existing partners once rather than scanning connections per card
  const partners = new Set<string>()
  for (const c of connections) {
    if (c.fromEntityId === sourceId) partners.add(c.toEntityId)
    else if (c.toEntityId === sourceId) partners.add(c.fromEntityId)
  }
  for (const e of all) {
    if (e.id !== sourceId && layersConnectable(source.layer, e.layer) && !partners.has(e.id)) targets.add(e.id)
  }
  return targets
}

/**
 * Order candidate targets the way they are painted: other layers first
 * (farther first), the current layer last, so hit-testing from the end finds
 * the card drawn on top.
 */
export function inPaintOrder<T extends { layer: number }>(cards: T[], currentLayer: number): T[] {
  return cards
    .map((card, i) => ({ card, i, d: Math.abs(card.layer - currentLayer) }))
    .sort((a, b) => b.d - a.d || a.i - b.i)
    .map(x => x.card)
}

/**
 * The topmost card containing `point`, given `cards` in paint order (last is
 * on top). `pad` grows every card's hit box, for fingers.
 */
export function cardAt<T extends Positioned>(point: Point, cards: T[], pad = 0): T | null {
  for (let i = cards.length - 1; i >= 0; i--) {
    const c = cards[i]
    if (
      point.x >= c.positionX - pad &&
      point.x <= c.positionX + ENTITY_WIDTH + pad &&
      point.y >= c.positionY - pad &&
      point.y <= c.positionY + entityHeight(c) + pad
    ) return c
  }
  return null
}

export type AnchorSide = 'left' | 'right' | 'top' | 'bottom'

export interface Anchor extends Point {
  side: AnchorSide
}

/** Midpoints of a card's four edges, in card-local coordinates. */
export function localAnchors(width: number, height: number): Anchor[] {
  return [
    { side: 'left', x: 0, y: height / 2 },
    { side: 'right', x: width, y: height / 2 },
    { side: 'top', x: width / 2, y: 0 },
    { side: 'bottom', x: width / 2, y: height },
  ]
}

/** Midpoints of a card's four edges, in world coordinates. */
export function anchors(card: Positioned): Anchor[] {
  return localAnchors(ENTITY_WIDTH, entityHeight(card))
    .map(a => ({ ...a, x: card.positionX + a.x, y: card.positionY + a.y }))
}

/** The anchor of `card` closest to `point`. */
export function nearestAnchor(card: Positioned, point: Point): Anchor {
  let best: Anchor | null = null
  let bestD = Infinity
  for (const a of anchors(card)) {
    const d = (a.x - point.x) ** 2 + (a.y - point.y) ** 2
    if (d < bestD) { bestD = d; best = a }
  }
  return best!
}

/**
 * Route of the in-progress connection: from the source card to the pointer
 * or, over a valid target, to that card. Uses the same side choice and
 * curve as drawn connections (see connectionRoute in geometry.ts), so the
 * preview turns into the line you get.
 */
export function previewRoute(source: Positioned, pointer: Point, target: Positioned | null): ConnectionRoute {
  return connectionRoute(entityBox(source), target ? entityBox(target) : pointBox(pointer))
}
