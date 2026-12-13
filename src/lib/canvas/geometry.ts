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
