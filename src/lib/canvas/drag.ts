// Pure drag math for moving cards on the canvas. No React, no stores.
//
// A drag moves a group of cards (the selection, or just the card under the
// pointer) by one shared offset. Only the lead card follows the pointer; the
// others keep their position relative to it. While dragging, the offset is
// the only thing that changes, so the canvas can render it without touching
// the entity store; on drop it becomes one undoable move.
import { EntityWithRelations } from '@/lib/types'
import { calculateSnapping, entityHeight, snapToGrid, Point, SnapResult, Positioned } from './geometry'

export interface DragGroup {
  /** The card under the pointer, whose position the drag follows. */
  leadId: string
  /** Every card that moves, lead included. */
  ids: ReadonlySet<string>
  /** Where each card started. */
  starts: ReadonlyMap<string, Point>
}

/**
 * The cards a drag of `leadId` moves: the whole selection when the lead is
 * selected, otherwise the lead alone. Ids missing from `entities` are skipped.
 */
export function dragGroup(
  leadId: string,
  selected: ReadonlySet<string>,
  entities: ReadonlyMap<string, Positioned>
): DragGroup | null {
  const lead = entities.get(leadId)
  if (!lead) return null
  const members = selected.has(leadId) ? selected : new Set([leadId])
  const ids = new Set<string>()
  const starts = new Map<string, Point>()
  members.forEach(id => {
    const e = entities.get(id)
    if (!e) return
    ids.add(id)
    starts.set(id, { x: e.positionX, y: e.positionY })
  })
  return { leadId, ids, starts }
}

export interface DragSnapOptions {
  /** Grid size to snap to, or null for no grid snapping. */
  grid: number | null
  /** Distance within which the lead card aligns with another card, or null for no alignment snapping. */
  alignDistance: number | null
  /** Cards the lead may align with (cards in the drag group are ignored). */
  others: EntityWithRelations[]
}

/**
 * Snap the lead card's proposed top-left: first to the grid, then to the
 * edges and centres of nearby cards that aren't being dragged.
 */
export function snapDragPosition(
  group: DragGroup,
  lead: Positioned,
  position: Point,
  { grid, alignDistance, others }: DragSnapOptions
): SnapResult {
  const p = grid ? snapToGrid(position, grid) : position
  if (alignDistance === null) return { snappedPosition: p, guides: [] }
  const candidates = others.filter(e => !group.ids.has(e.id))
  return calculateSnapping(p, candidates, alignDistance, entityHeight(lead))
}

/** The shared offset of the group when the lead card is at `leadPosition`. */
export function dragOffset(group: DragGroup, leadPosition: Point): Point {
  const start = group.starts.get(group.leadId) ?? leadPosition
  return { x: leadPosition.x - start.x, y: leadPosition.y - start.y }
}

export function offsetPoint(p: Point, offset: Point | null | undefined): Point {
  return offset ? { x: p.x + offset.x, y: p.y + offset.y } : p
}

/** Where an entity is drawn while a drag offset may apply to it. */
export function displayedPosition<T extends { id: string; positionX: number; positionY: number }>(
  entity: T,
  drag: { ids: ReadonlySet<string>; offset: Point } | null
): T {
  if (!drag || !drag.ids.has(entity.id) || (drag.offset.x === 0 && drag.offset.y === 0)) return entity
  return { ...entity, positionX: entity.positionX + drag.offset.x, positionY: entity.positionY + drag.offset.y }
}

export interface DragMove {
  id: string
  from: Point
  to: Point
}

/** One move per card in the group, for the undoable command on drop. */
export function dragMoves(group: DragGroup, offset: Point): DragMove[] {
  const moves: DragMove[] = []
  group.starts.forEach((from, id) => moves.push({ id, from, to: offsetPoint(from, offset) }))
  return moves
}
