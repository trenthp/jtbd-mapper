'use client'

import { memo } from 'react'
import { Group } from 'react-konva'
import { EntityNode } from './EntityNode'
import { ConnectionPath } from './ConnectionPath'
import { getEntityVisual, layerOpacity } from './layerVisuals'
import { EntityWithRelations, LayerConnectionWithEntities } from '@/lib/types'
import { ReconciliationStatus } from '@prisma/client'

interface OtherLayerProps {
  layer: number
  /** Layers away from the current one; sets how faded this layer is. */
  distance: number
  entities: EntityWithRelations[]
  connections: LayerConnectionWithEntities[]
  reconciliationStates: Map<string, ReconciliationStatus>
}

const noop = () => {}
const noDrag = () => false

/**
 * Non-interactive rendering of a layer other than the current one. The fade
 * is applied once, on the group, so cards and connections share it.
 * Memoised: it re-renders only when this layer's data changes.
 */
export const OtherLayer = memo(function OtherLayer({ layer, distance, entities, connections, reconciliationStates }: OtherLayerProps) {
  if (entities.length === 0 && connections.length === 0) return null
  return (
    <Group opacity={layerOpacity(distance)} listening={false} name={`layer-${layer}`}>
      {connections.map(connection => (
        <ConnectionPath
          key={connection.id}
          connection={connection}
          isSelected={false}
          onClick={noop}
        />
      ))}
      {entities.map(entity => (
        <EntityNode
          key={entity.id}
          entity={entity}
          visual={getEntityVisual({
            reconciliation: reconciliationStates.get(entity.id),
            isSelected: false,
            isConnectionSource: false,
            context: 'other',
          })}
          isSelected={false}
          isInteractable={false}
          onClick={noop}
          onDragStart={noDrag}
          onDragEnd={noop}
        />
      ))}
    </Group>
  )
})
