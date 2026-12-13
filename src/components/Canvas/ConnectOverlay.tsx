'use client'

import { memo } from 'react'
import { Group, Line, Text } from 'react-konva'
import { useConnectStore } from '@/stores/connectStore'
import { useEntityStore } from '@/stores/entityStore'
import { previewLine } from '@/lib/canvas/connect'
import { layerDef } from '@/lib/entityTypes'
import { EntityWithRelations } from '@/lib/types'
import { ReconciliationStatus } from '@prisma/client'
import { EntityNode } from './EntityNode'
import { getEntityVisual } from './layerVisuals'
import { CONNECT_VISUALS } from './connectVisuals'

/**
 * The line of a connection in progress, from the source card to the pointer
 * (or to the target under it). Subscribes to the pointer itself, so it is the
 * only thing that re-renders as the pointer moves.
 */
export function ConnectPreview() {
  const sourceId = useConnectStore(s => s.sourceId)
  const pointer = useConnectStore(s => s.pointer)
  const hoverTargetId = useConnectStore(s => s.hoverTargetId)
  const source = useEntityStore(s => (sourceId ? s.entities.get(sourceId) : undefined))
  const target = useEntityStore(s => (hoverTargetId ? s.entities.get(hoverTargetId) : undefined))
  if (!source || !pointer) return null

  const { from, to } = previewLine(source, pointer, target ?? null)
  const style = target ? CONNECT_VISUALS.previewOnTarget : CONNECT_VISUALS.preview
  return (
    <Line
      points={[from.x, from.y, to.x, to.y]}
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
export const RaisedTargets = memo(function RaisedTargets({ entities, reconciliationStates }: RaisedTargetsProps) {
  return (
    <>
      {entities.map(entity => (
        <Group key={entity.id} listening={false}>
          <Text
            x={entity.positionX}
            y={entity.positionY - CONNECT_VISUALS.raisedLabel.offsetY}
            text={`Layer ${entity.layer} · ${layerDef(entity.layer).name}`}
            fontSize={CONNECT_VISUALS.raisedLabel.fontSize}
            fill={CONNECT_VISUALS.raisedLabel.fill}
            fontStyle="bold"
            perfectDrawEnabled={false}
          />
          <EntityNode
            entity={entity}
            visual={getEntityVisual({
              reconciliation: reconciliationStates.get(entity.id),
              isSelected: false,
              context: 'other',
            })}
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
