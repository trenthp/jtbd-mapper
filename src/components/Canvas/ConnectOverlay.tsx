'use client'

import { memo } from 'react'
import { Group, Line, Rect } from 'react-konva'
import { useConnectStore } from '@/stores/connectStore'
import { useEntityStore } from '@/stores/entityStore'
import { previewRoute } from '@/lib/canvas/connect'
import { routePoints } from '@/lib/canvas/geometry'
import { monoTextWidth, type MonoFont } from '@/lib/canvas/cardLayout'
import { layerDef } from '@/lib/entityTypes'
import { EntityWithRelations } from '@/lib/types'
import { ReconciliationStatus } from '@prisma/client'
import { EntityNode } from './EntityNode'
import { isFlaggedForReview } from './layerVisuals'
import { CONNECT_VISUALS } from './connectVisuals'
import { MonoText } from './MonoText'
import { layerColor } from './palette'

/**
 * The curve of a connection in progress, from the source card to the pointer
 * (or to the target under it), routed like a finished connection. Subscribes
 * to the pointer itself, so it is the only thing that re-renders as the
 * pointer moves.
 */
export function ConnectPreview() {
  const sourceId = useConnectStore(s => s.sourceId)
  const pointer = useConnectStore(s => s.pointer)
  const hoverTargetId = useConnectStore(s => s.hoverTargetId)
  const source = useEntityStore(s => (sourceId ? s.entities.get(sourceId) : undefined))
  const target = useEntityStore(s => (hoverTargetId ? s.entities.get(hoverTargetId) : undefined))
  if (!source || !pointer) return null

  const route = previewRoute(source, pointer, target ?? null)
  const style = target ? CONNECT_VISUALS.previewOnTarget : CONNECT_VISUALS.preview
  return (
    <Line
      points={routePoints(route)}
      bezier
      stroke={style.stroke}
      strokeWidth={style.strokeWidth}
      dash={style.dash}
      lineCap="round"
      listening={false}
      perfectDrawEnabled={false}
    />
  )
}

interface RaisedTargetsProps {
  /** Valid targets on the layers next to the current one. */
  entities: EntityWithRelations[]
  reconciliationStates: Map<string, ReconciliationStatus>
  untracedIds: ReadonlySet<string>
}

const noop = () => {}
const noDrag = () => false

/**
 * While connecting, valid targets on the adjacent layers are drawn again at
 * full strength above the ghosted layers (but below the current layer's
 * cards), outlined as targets and labelled with their layer, so a
 * cross-layer connection is as easy to aim as a same-layer one. They don't
 * listen for events: targets are found by hit-testing (see useConnecting).
 */
export const RaisedTargets = memo(function RaisedTargets({ entities, reconciliationStates, untracedIds }: RaisedTargetsProps) {
  return (
    <>
      {entities.map(entity => (
        <Group key={entity.id} listening={false}>
          <LayerTag x={entity.positionX} y={entity.positionY - CONNECT_VISUALS.raisedLabel.offsetY} layer={entity.layer} />
          <EntityNode
            entity={entity}
            isFlagged={isFlaggedForReview(reconciliationStates.get(entity.id))}
            isUntraced={untracedIds.has(entity.id)}
            isSelected={false}
            isInteractable={false}
            connectRole="target"
            onClick={noop}
            onDragStart={noDrag}
            onDragEnd={noop}
          />
        </Group>
      ))}
    </>
  )
})

const TAG_FONT: MonoFont = { size: CONNECT_VISUALS.raisedLabel.fontSize, letterSpacing: 0.6, weight: 700 }

/** Ink tag "■ L2 · SPECIFICATIONS" above a raised card, the square in the layer's colour. */
function LayerTag({ x, y, layer }: { x: number; y: number; layer: number }) {
  const { height, padX, swatch, fill, text: textColor } = CONNECT_VISUALS.raisedLabel
  const text = `L${layer} · ${layerDef(layer).name.toUpperCase()}`
  const width = padX + swatch + padX + monoTextWidth(text, TAG_FONT) - TAG_FONT.letterSpacing + padX
  return (
    <Group x={x} y={y}>
      <Rect width={width} height={height} fill={fill} perfectDrawEnabled={false} />
      <Rect x={padX} y={(height - swatch) / 2} width={swatch} height={swatch} fill={layerColor(layer)} perfectDrawEnabled={false} />
      <MonoText x={padX * 2 + swatch} y={0} height={height} text={text} font={TAG_FONT} fill={textColor} />
    </Group>
  )
}
