// Pure geometry helpers for the canvas. No React, no stores — easy to test.
import type Konva from 'konva'
import { EntityWithRelations, SnapGuide } from '@/lib/types'
import { CARD_WIDTH, CARD_MIN_HEIGHT, entityHeight, type CardEntity } from './cardLayout'

export const ENTITY_WIDTH = CARD_WIDTH
/** Height of a card with short text; real cards grow to fit their title and
 *  description (see `entityHeight` in cardLayout.ts). */
export const ENTITY_HEIGHT = CARD_MIN_HEIGHT
export { entityHeight }

/** What the geometry helpers read from an entity. */
export type Positioned = CardEntity & { positionX: number; positionY: number }

export interface Point {
  x: number
  y: number
}

/** Convert a pointer position in stage (screen) pixels to world coordinates. */
export function stageToWorld(stage: Konva.Stage, pointer: Point): Point {
  return {
    x: (pointer.x - stage.x()) / stage.scaleX(),
    y: (pointer.y - stage.y()) / stage.scaleY(),
  }
}

/** Convert a world coordinate to stage (screen) pixels. */
export function worldToStage(stage: Konva.Stage, world: Point): Point {
  return {
    x: world.x * stage.scaleX() + stage.x(),
    y: world.y * stage.scaleY() + stage.y(),
  }
}

export function entityCenter(entity: Positioned): Point {
  return { x: entity.positionX + ENTITY_WIDTH / 2, y: entity.positionY + entityHeight(entity) / 2 }
}

export type ConnectionPoint = 'left' | 'right' | 'top' | 'bottom' | string

export function getConnectionPointPosition(entity: Positioned, point: ConnectionPoint): Point {
  const h = entityHeight(entity)
  switch (point) {
    case 'left':
      return { x: entity.positionX, y: entity.positionY + h / 2 }
    case 'right':
      return { x: entity.positionX + ENTITY_WIDTH, y: entity.positionY + h / 2 }
    case 'top':
      return { x: entity.positionX + ENTITY_WIDTH / 2, y: entity.positionY }
    case 'bottom':
      return { x: entity.positionX + ENTITY_WIDTH / 2, y: entity.positionY + h }
    default:
      return entityCenter(entity)
  }
}

/** IDs of entities whose bounding box intersects the rectangle spanned by a and b. */
export function entitiesIntersectingRect(
  entities: EntityWithRelations[],
  a: Point,
  b: Point
): string[] {
  const left = Math.min(a.x, b.x)
  const top = Math.min(a.y, b.y)
  const right = Math.max(a.x, b.x)
  const bottom = Math.max(a.y, b.y)
  // A click without movement is not a rubber-band selection
  if (right === left || bottom === top) return []
  return entities
    .filter(e =>
      e.positionX < right &&
      e.positionX + ENTITY_WIDTH > left &&
      e.positionY < bottom &&
      e.positionY + entityHeight(e) > top
    )
    .map(e => e.id)
}

export interface SnapResult {
  snappedPosition: Point
  guides: SnapGuide[]
}

/**
 * Snap `position` (top-left of the dragged entity) to the edges and centres
 * of `others` when within `snapDistance`. On each axis the nearest
 * candidate wins; ties go to the earlier entity. `draggedHeight` is the
 * dragged card's own height (cards grow with their content).
 */
export function calculateSnapping(
  position: Point,
  others: EntityWithRelations[],
  snapDistance: number,
  draggedHeight: number = ENTITY_HEIGHT
): SnapResult {
  let snappedX = position.x
  let snappedY = position.y
  let bestDx = snapDistance
  let bestDy = snapDistance
  let guideX: Omit<SnapGuide, 'id'> | null = null
  let guideY: Omit<SnapGuide, 'id'> | null = null

  const dragged = {
    left: position.x,
    right: position.x + ENTITY_WIDTH,
    top: position.y,
    bottom: position.y + draggedHeight,
    centerX: position.x + ENTITY_WIDTH / 2,
    centerY: position.y + draggedHeight / 2,
  }

  // Each candidate: [dragged edge, target edge, resulting x/y for the entity's top-left]
  for (const entity of others) {
    const left = entity.positionX
    const right = entity.positionX + ENTITY_WIDTH
    const centerX = entity.positionX + ENTITY_WIDTH / 2
    const candidates: Array<[number, number, number]> = [
      [dragged.left, left, left],
      [dragged.right, right, right - ENTITY_WIDTH],
      [dragged.centerX, centerX, centerX - ENTITY_WIDTH / 2],
      [dragged.left, right, right],
      [dragged.right, left, left - ENTITY_WIDTH],
    ]
    for (const [from, to, result] of candidates) {
      const d = Math.abs(from - to)
      if (d < bestDx) {
        bestDx = d
        snappedX = result
        guideX = { type: 'vertical', position: to, entities: [entity.id] }
      }
    }
  }

  for (const entity of others) {
    const top = entity.positionY
    const h = entityHeight(entity)
    const bottom = entity.positionY + h
    const centerY = entity.positionY + h / 2
    const candidates: Array<[number, number, number]> = [
      [dragged.top, top, top],
      [dragged.bottom, bottom, bottom - draggedHeight],
      [dragged.centerY, centerY, centerY - draggedHeight / 2],
      [dragged.top, bottom, bottom],
      [dragged.bottom, top, top - draggedHeight],
    ]
    for (const [from, to, result] of candidates) {
      const d = Math.abs(from - to)
      if (d < bestDy) {
        bestDy = d
        snappedY = result
        guideY = { type: 'horizontal', position: to, entities: [entity.id] }
      }
    }
  }

  const guides = [guideX, guideY]
    .filter((g): g is Omit<SnapGuide, 'id'> => g !== null)
    .map((g, i) => ({ ...g, id: `guide-${i}` }))
  return { snappedPosition: { x: snappedX, y: snappedY }, guides }
}

/** Bounding box + zoom/offset that fits all entities into a width×height view. */
export function fitToEntities(
  entities: Array<{ positionX: number; positionY: number }>,
  width: number,
  height: number,
  padding = 400
): { scale: number; x: number; y: number } | null {
  if (entities.length === 0) return null
  const xs = entities.map(e => e.positionX)
  const ys = entities.map(e => e.positionY)
  const minX = Math.min(...xs), maxX = Math.max(...xs)
  const minY = Math.min(...ys), maxY = Math.max(...ys)
  const scale = Math.min(width / (maxX - minX + padding), height / (maxY - minY + padding), 1)
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  return { scale, x: -centerX * scale + width / 2, y: -centerY * scale + height / 2 }
}

/** Round a position to the nearest grid intersection. */
export function snapToGrid(position: Point, gridSize: number): Point {
  return {
    x: Math.round(position.x / gridSize) * gridSize,
    y: Math.round(position.y / gridSize) * gridSize,
  }
}

/** Visible world rectangle of a stage `width`×`height` pixels with transform (x, y, scale). */
export function visibleWorldRect(
  view: { x: number; y: number; scale: number },
  width: number,
  height: number
): { left: number; top: number; right: number; bottom: number } {
  return {
    left: -view.x / view.scale,
    top: -view.y / view.scale,
    right: (width - view.x) / view.scale,
    bottom: (height - view.y) / view.scale,
  }
}

/**
 * Grid line positions covering `rect`. When zoomed out far enough that lines
 * would be closer than `minSpacingPx` on screen, every other line is dropped
 * (repeatedly), so the line count stays bounded at any zoom.
 */
export function gridLines(
  rect: { left: number; top: number; right: number; bottom: number },
  gridSize: number,
  scale: number,
  minSpacingPx = 8
): { step: number; xs: number[]; ys: number[] } {
  let step = gridSize
  while (step * scale < minSpacingPx) step *= 2
  const xs: number[] = []
  const ys: number[] = []
  for (let x = Math.floor(rect.left / step) * step; x <= rect.right; x += step) xs.push(x)
  for (let y = Math.floor(rect.top / step) * step; y <= rect.bottom; y += step) ys.push(y)
  return { step, xs, ys }
}

/** Convert a client (viewport CSS pixel) point to world coordinates. */
export function clientToWorld(
  client: Point,
  containerOrigin: Point,
  view: { x: number; y: number; scale: number }
): Point {
  return {
    x: (client.x - containerOrigin.x - view.x) / view.scale,
    y: (client.y - containerOrigin.y - view.y) / view.scale,
  }
}

// ---- connection routing ----

export type Side = 'left' | 'right' | 'top' | 'bottom'

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface RouteEnd extends Point {
  side: Side
}

/** A connection drawn as one cubic Bézier curve from `from` to `to`. */
export interface ConnectionRoute {
  from: RouteEnd
  to: RouteEnd
  c1: Point
  c2: Point
}

/** A card's box in world coordinates (height follows its content). */
export function entityBox(entity: Positioned): Box {
  return { x: entity.positionX, y: entity.positionY, width: ENTITY_WIDTH, height: entityHeight(entity) }
}

/** A zero-size box at `p`, for routing to the pointer. */
export function pointBox(p: Point): Box {
  return { x: p.x, y: p.y, width: 0, height: 0 }
}

export function sideMidpoint(box: Box, side: Side): Point {
  switch (side) {
    case 'left': return { x: box.x, y: box.y + box.height / 2 }
    case 'right': return { x: box.x + box.width, y: box.y + box.height / 2 }
    case 'top': return { x: box.x + box.width / 2, y: box.y }
    case 'bottom': return { x: box.x + box.width / 2, y: box.y + box.height }
  }
}

const NORMALS: Record<Side, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
}

/**
 * Which side of `a` a connection leaves by and which side of `b` it enters
 * by. Compares the gaps between the boxes: when they are further apart
 * vertically than horizontally the line runs bottom → top (or top →
 * bottom), otherwise right → left (or left → right). Gaps rather than centre
 * distances, because cards are much wider than tall: a card diagonally above
 * another still connects top/bottom. Overlapping boxes (both gaps negative)
 * pick the axis that overlaps least; a tie goes horizontal.
 */
export function connectionSides(a: Box, b: Box): { from: Side; to: Side } {
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2
  const bx = b.x + b.width / 2, by = b.y + b.height / 2
  const gapX = Math.abs(bx - ax) - (a.width + b.width) / 2
  const gapY = Math.abs(by - ay) - (a.height + b.height) / 2
  if (gapY > gapX) return by >= ay ? { from: 'bottom', to: 'top' } : { from: 'top', to: 'bottom' }
  return bx >= ax ? { from: 'right', to: 'left' } : { from: 'left', to: 'right' }
}

/** How far the control points reach out of each side: half the span along that axis, within limits. */
function controlReach(from: Point, to: Point, side: Side): number {
  const span = side === 'left' || side === 'right' ? Math.abs(to.x - from.x) : Math.abs(to.y - from.y)
  return Math.min(160, Math.max(24, span / 2))
}

/**
 * The curve between two boxes: leaves `a` and enters `b` at the midpoints
 * of the sides `connectionSides` chooses, each end leaving its side at a
 * right angle. Pass `pointBox(p)` as `b` to route to a free point (the
 * pointer, while connecting).
 */
export function connectionRoute(a: Box, b: Box): ConnectionRoute {
  const sides = connectionSides(a, b)
  const p0 = sideMidpoint(a, sides.from)
  const p3 = sideMidpoint(b, sides.to)
  const d = controlReach(p0, p3, sides.from)
  const n0 = NORMALS[sides.from], n3 = NORMALS[sides.to]
  return {
    from: { ...p0, side: sides.from },
    to: { ...p3, side: sides.to },
    c1: { x: p0.x + n0.x * d, y: p0.y + n0.y * d },
    c2: { x: p3.x + n3.x * d, y: p3.y + n3.y * d },
  }
}

/** The route as Konva points for a `bezier` Line: start, two controls, end. */
export function routePoints(r: ConnectionRoute): number[] {
  return [r.from.x, r.from.y, r.c1.x, r.c1.y, r.c2.x, r.c2.y, r.to.x, r.to.y]
}

/** Point on the route at `t` (0 = start, 1 = end). */
export function routePointAt(r: ConnectionRoute, t: number): Point {
  const u = 1 - t
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
  return {
    x: a * r.from.x + b * r.c1.x + c * r.c2.x + d * r.to.x,
    y: a * r.from.y + b * r.c1.y + c * r.c2.y + d * r.to.y,
  }
}

/** Unit direction of travel along the route at `t` (towards the end). */
export function routeDirectionAt(r: ConnectionRoute, t: number): Point {
  const u = 1 - t
  let x = 3 * u * u * (r.c1.x - r.from.x) + 6 * u * t * (r.c2.x - r.c1.x) + 3 * t * t * (r.to.x - r.c2.x)
  let y = 3 * u * u * (r.c1.y - r.from.y) + 6 * u * t * (r.c2.y - r.c1.y) + 3 * t * t * (r.to.y - r.c2.y)
  const len = Math.hypot(x, y)
  if (len < 1e-9) {
    x = r.to.x - r.from.x
    y = r.to.y - r.from.y
    const l2 = Math.hypot(x, y) || 1
    return { x: x / l2, y: y / l2 }
  }
  return { x: x / len, y: y / len }
}

/**
 * The top-left position nearest to `preferred` where a `size` box overlaps
 * none of `occupied` (with `gap` clear around it). Searches a grid of `step`
 * out to `maxRadius`; falls back to `preferred` if everything is taken.
 * Used so a new card never lands on top of a card on any layer.
 */
export function findFreeSpot(
  preferred: Point,
  size: { width: number; height: number },
  occupied: Box[],
  { gap = 24, step = 32, maxRadius = 1600 }: { gap?: number; step?: number; maxRadius?: number } = {},
): Point {
  const free = (p: Point) => occupied.every(b =>
    p.x + size.width + gap <= b.x || b.x + b.width + gap <= p.x ||
    p.y + size.height + gap <= b.y || b.y + b.height + gap <= p.y)
  if (free(preferred)) return preferred

  const n = Math.floor(maxRadius / step)
  const offsets: Point[] = []
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      if ((i || j) && Math.hypot(i, j) <= n) offsets.push({ x: i * step, y: j * step })
    }
  }
  offsets.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
  for (const o of offsets) {
    const p = { x: preferred.x + o.x, y: preferred.y + o.y }
    if (free(p)) return p
  }
  return preferred
}
